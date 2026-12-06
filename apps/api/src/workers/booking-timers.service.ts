import { Injectable, Logger } from '@nestjs/common';
import type { PaymentGateway } from '@icutz/shared';
import { PaymentGatewayService } from '../payments/payment-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from '../bookings/bookings.service';

@Injectable()
export class BookingTimersService {
  private readonly logger = new Logger(BookingTimersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentGatewayService,
    private readonly bookingsService: BookingsService,
  ) {}

  /**
   * Runs every 15 minutes (or via BullMQ repeatable job) to reconcile stuck PAYMENT_PENDING bookings.
   */
  async reconcilePendingPayments(): Promise<{ checked: number; expired: number; recovered: number }> {
    const staleThreshold = new Date();
    const stuckBookings = await this.prisma.booking.findMany({
      where: { status: 'PAYMENT_PENDING' },
      include: { transactions: true },
    });

    let expired = 0;
    let recovered = 0;

    for (const booking of stuckBookings) {
      const tx = booking.transactions[0];
      if (!tx) continue;
      const gatewayStatus = await this.payments.verifyTransactionStatus(
        booking.paymentGateway as PaymentGateway,
        tx.reference,
      );

      if (gatewayStatus === 'SUCCEEDED') {
        await this.bookingsService.confirmPaymentFromWebhook(tx.reference, { reconciled: true });
        recovered += 1;
      } else if (
        gatewayStatus === 'FAILED' ||
        (booking.slotLockExpiresAt && booking.slotLockExpiresAt < staleThreshold)
      ) {
        await this.prisma.booking.update({
          where: { id: booking.id },
          data: { status: gatewayStatus === 'FAILED' ? 'PAYMENT_FAILED' : 'EXPIRED' },
        });
        expired += 1;
      }
    }

    this.logger.log(`Reconciled ${stuckBookings.length} pending bookings.`);
    return { checked: stuckBookings.length, expired, recovered };
  }

  /**
   * Expires PENDING_ACCEPTANCE bookings exceeding the 30-min Barber SLA and triggers 100% auto-refund.
   */
  async expireTimedOutBarberSlas(): Promise<number> {
    const expiredBookings = await this.prisma.booking.findMany({
      where: {
        status: 'PENDING_ACCEPTANCE',
        slaExpiresAt: { lt: new Date() },
      },
    });

    for (const booking of expiredBookings) {
      await this.prisma.booking.update({
        where: { id: booking.id },
        data: { status: 'AUTO_EXPIRED', payoutStatus: 'FROZEN' },
      });
      await this.payments.triggerRefund({
        gateway: booking.paymentGateway as PaymentGateway,
        transactionReference: booking.referenceCode.replace('#', ''),
        amountKobo: booking.totalPaidKobo,
        reason: '30-minute Barber SLA expired',
      });
    }

    return expiredBookings.length;
  }

  /**
   * Clears undisputed COMPLETED bookings to CLEARED payout status 24 hours after completion.
   */
  async clearCompletedPayouts(): Promise<number> {
    const cutoff = new Date(Date.now() - 24 * 3_600_000);
    const res = await this.prisma.booking.updateMany({
      where: {
        status: 'COMPLETED',
        payoutStatus: 'PENDING_CLEARANCE',
        completedAt: { lt: cutoff },
      },
      data: {
        payoutStatus: 'CLEARED',
        payoutClearedAt: new Date(),
      },
    });
    return res.count;
  }
}
