import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  assertBookingTransition,
  calculateBookingPricing,
  calculateCancellationSettlement,
  evaluateBarberRatingPolicy,
  evaluateBarberStrikePolicy,
  formatNairaFromKobo,
  shouldRevealHomeAddress,
  sumServiceDurationsMinutes,
  type BookingStatus,
  type PaymentGateway,
  type ServiceDeliveryMode,
} from '@icutz/shared';
import { AnalyticsService } from '../analytics/analytics.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PaymentGatewayService } from '../payments/payment-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

export function sanitizeBookingForBarber<
  T extends { status: string; homeStreetAddress?: string | null; homeLandmark?: string | null },
>(booking: T): T {
  if (shouldRevealHomeAddress(booking.status as BookingStatus)) {
    return booking;
  }
  return {
    ...booking,
    homeStreetAddress: null,
    homeLandmark: null,
  };
}

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentGatewayService,
    private readonly notifications: NotificationsService,
    private readonly analytics: AnalyticsService,
    private readonly redis: RedisService,
  ) {}

  async createCheckout(
    clientId: string,
    input: {
      barberId: string;
      serviceIds: string[];
      slotStartIso: string;
      deliveryMode: ServiceDeliveryMode;
      homeStreetAddress?: string;
      homeLandmark?: string;
      paymentGateway: PaymentGateway;
      idempotencyKey: string;
    },
  ) {
    // Idempotent retry protection
    const existingByIdem = await this.prisma.booking.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { transactions: true },
    });
    if (existingByIdem) {
      return {
        booking: existingByIdem,
        paymentReference: existingByIdem.transactions[0]?.reference,
      };
    }

    const client = await this.prisma.user.findUniqueOrThrow({ where: { id: clientId } });
    if (!client.isPhoneVerified) {
      throw new ForbiddenException('Verify your phone number before booking.');
    }

    const barber = await this.prisma.barberProfile.findUnique({
      where: { id: input.barberId },
      include: { city: true, user: true },
    });
    if (!barber || barber.kycStatus !== 'APPROVED' || barber.user.status !== 'ACTIVE' || !barber.city.isActive) {
      throw new BadRequestException('Selected barber is not available for bookings.');
    }

    const services = await this.prisma.serviceCatalog.findMany({
      where: { id: { in: input.serviceIds }, isActive: true },
    });
    if (services.length !== input.serviceIds.length) {
      throw new BadRequestException('One or more selected services are unavailable.');
    }

    const settings = await this.prisma.platformSetting.findUnique({ where: { id: 'global' } });
    const commissionBps = barber.commissionOverrideBps ?? settings?.globalCommissionBps ?? 1500;
    const pricing = calculateBookingPricing({
      servicePricesKobo: services.map((s) => s.basePriceKobo),
      deliveryMode: input.deliveryMode,
      homeServiceSurchargeKobo: barber.homeServiceSurchargeKobo,
      commissionBps,
    });

    const totalDurationMinutes = Math.max(
      15,
      sumServiceDurationsMinutes(services.map((s) => s.durationMinutes)),
    );
    const slotStartAt = new Date(input.slotStartIso);
    const slotEndAt = new Date(slotStartAt.getTime() + totalDurationMinutes * 60_000);
    const slotLockExpiresAt = new Date(Date.now() + 10 * 60_000);
    const paymentRef = `ICZ-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    try {
      const booking = await this.prisma.$transaction(async (tx) => {
        const created = await tx.booking.create({
          data: {
            referenceCode: `#${paymentRef}`,
            clientId,
            barberId: barber.id,
            deliveryMode: input.deliveryMode,
            city: barber.city.name,
            neighbourhood: barber.neighbourhood,
            salonAddressSnapshot: input.deliveryMode === 'SALON' ? barber.salonAddress : null,
            homeStreetAddress: input.deliveryMode === 'HOME' ? input.homeStreetAddress : null,
            homeLandmark: input.deliveryMode === 'HOME' ? input.homeLandmark : null,
            slotStartAt,
            slotEndAt,
            totalDurationMinutes,
            serviceBaseTotalKobo: pricing.serviceBaseTotalKobo,
            homeServiceFeeKobo: pricing.homeServiceFeeKobo,
            totalPaidKobo: pricing.totalPaidKobo,
            commissionBpsSnapshot: commissionBps,
            platformCommissionKobo: pricing.platformCommissionKobo,
            barberNetKobo: pricing.barberNetKobo,
            status: 'PAYMENT_PENDING',
            checkInPin: String(Math.floor(1000 + Math.random() * 9000)),
            paymentGateway: input.paymentGateway,
            idempotencyKey: input.idempotencyKey,
            slotLockExpiresAt,
            items: {
              create: services.map((s) => ({
                serviceId: s.id,
                nameSnapshot: s.name,
                priceKoboSnapshot: s.basePriceKobo,
                durationMinutesSnapshot: s.durationMinutes,
              })),
            },
            transactions: {
              create: {
                gateway: input.paymentGateway,
                reference: paymentRef,
                idempotencyKey: input.idempotencyKey,
                amountKobo: pricing.totalPaidKobo,
                status: 'PENDING',
              },
            },
          },
        });
        return created;
      });

      const checkout = await this.payments.initializeCheckout({
        gateway: input.paymentGateway,
        email: client.email,
        amountKobo: pricing.totalPaidKobo,
        reference: paymentRef,
      });

      await this.analytics.logEvent({
        eventName: 'payment_initiated',
        userId: clientId,
        bookingId: booking.id,
        city: barber.city.name,
      });

      return { booking, checkout };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === '23P01') {
        throw new ConflictException('This barber time slot was just locked by another booking.');
      }
      throw err;
    }
  }

  async confirmPaymentFromWebhook(reference: string, rawPayload: unknown) {
    const txRecord = await this.prisma.paymentTransaction.findUnique({
      where: { reference },
      include: {
        booking: {
          include: {
            client: true,
            barber: { include: { user: true } },
          },
        },
      },
    });
    if (!txRecord) throw new NotFoundException('Transaction reference not found.');
    if (txRecord.status === 'SUCCEEDED') return txRecord.booking;

    assertBookingTransition(txRecord.booking.status as BookingStatus, 'PENDING_ACCEPTANCE');

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.update({
        where: { id: txRecord.id },
        data: { status: 'SUCCEEDED', verifiedAt: new Date(), rawWebhookPayload: rawPayload as object },
      });
      return tx.booking.update({
        where: { id: txRecord.bookingId },
        data: {
          status: 'PENDING_ACCEPTANCE',
          slotLockExpiresAt: null,
          slaExpiresAt: new Date(Date.now() + 30 * 60_000),
        },
      });
    });

    await this.notifications.sendPaymentReceiptEmail({
      toEmail: txRecord.booking.client.email,
      clientName: txRecord.booking.client.fullName,
      referenceCode: updated.referenceCode,
      amountFormatted: formatNairaFromKobo(updated.totalPaidKobo),
      barberName: txRecord.booking.barber.user.fullName,
    });

    await this.notifications.sendPushNotification({
      userId: txRecord.booking.barber.userId,
      fcmToken: txRecord.booking.barber.user.fcmToken,
      title: 'New Booking Request (30-min SLA)',
      body: `${updated.deliveryMode === 'HOME' ? 'Home Service' : 'Salon'} in ${updated.neighbourhood} · ${formatNairaFromKobo(updated.barberNetKobo)} net`,
    });

    await this.analytics.logEvent({
      eventName: 'payment_succeeded',
      userId: updated.clientId,
      bookingId: updated.id,
      city: updated.city,
    });

    return updated;
  }

  async barberAccept(barberUserId: string, bookingId: string) {
    const booking = await this.getBookingForBarberOrThrow(barberUserId, bookingId);
    assertBookingTransition(booking.status as BookingStatus, 'CONFIRMED');

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CONFIRMED', slaExpiresAt: null },
    });

    await this.analytics.logEvent({
      eventName: 'barber_accepted',
      userId: barberUserId,
      bookingId,
      city: updated.city,
    });

    return updated;
  }

  async barberDecline(barberUserId: string, bookingId: string, reason: string) {
    const booking = await this.getBookingForBarberOrThrow(barberUserId, bookingId);
    assertBookingTransition(booking.status as BookingStatus, 'DECLINED');

    const updated = await this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'DECLINED', rejectionReason: reason, slaExpiresAt: null },
    });

    await this.payments.triggerRefund({
      gateway: updated.paymentGateway as PaymentGateway,
      transactionReference: updated.referenceCode.replace('#', ''),
      amountKobo: updated.totalPaidKobo,
      reason: `Barber declined: ${reason}`,
    });

    return updated;
  }

  async startServiceWithPin(barberUserId: string, bookingId: string, pin: string) {
    const booking = await this.getBookingForBarberOrThrow(barberUserId, bookingId);
    assertBookingTransition(booking.status as BookingStatus, 'IN_PROGRESS');
    if (booking.checkInPin !== pin.trim()) {
      throw new BadRequestException('Invalid 4-digit check-in PIN.');
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'IN_PROGRESS' },
    });
  }

  async completeService(barberUserId: string, bookingId: string) {
    const booking = await this.getBookingForBarberOrThrow(barberUserId, bookingId);
    assertBookingTransition(booking.status as BookingStatus, 'COMPLETED');

    const updated = await this.prisma.$transaction(async (tx) => {
      const done = await tx.booking.update({
        where: { id: bookingId },
        data: { status: 'COMPLETED', completedAt: new Date() },
      });
      await tx.barberProfile.update({
        where: { id: booking.barberId },
        data: { completedJobsCount: { increment: 1 } },
      });
      return done;
    });

    await this.analytics.logEvent({
      eventName: 'booking_completed',
      userId: booking.clientId,
      bookingId,
      city: booking.city,
    });

    return updated;
  }

  async cancelBooking(actorUserId: string, bookingId: string, scenario: 'CLIENT_CANCEL' | 'BARBER_CANCEL') {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { barber: true },
    });
    if (!booking) throw new NotFoundException('Booking not found.');

    const nextState: BookingStatus =
      scenario === 'CLIENT_CANCEL' ? 'CANCELLED_BY_CLIENT' : 'CANCELLED_BY_BARBER';
    assertBookingTransition(booking.status as BookingStatus, nextState);

    const hoursBeforeSlot = (booking.slotStartAt.getTime() - Date.now()) / 3_600_000;
    const settlement = calculateCancellationSettlement({
      scenario,
      totalPaidKobo: booking.totalPaidKobo,
      commissionBps: booking.commissionBpsSnapshot,
      hoursBeforeSlot,
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: nextState,
          barberNetKobo: settlement.barberNetPayoutKobo,
          payoutStatus: settlement.barberNetPayoutKobo > 0 ? 'CLEARED' : 'FROZEN',
        },
      });

      if (settlement.issueBarberStrike) {
        await tx.barberStrike.create({
          data: {
            barberId: booking.barberId,
            bookingId: booking.id,
            reason: 'Cancelled after confirmation',
          },
        });
        const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000);
        const recentStrikes = await tx.barberStrike.count({
          where: { barberId: booking.barberId, createdAt: { gte: thirtyDaysAgo } },
        });
        const policy = evaluateBarberStrikePolicy(recentStrikes);
        if (policy.shouldSuspend) {
          const updatedUser = await tx.user.update({
            where: { id: booking.barber.userId },
            data: { status: 'SUSPENDED', tokenVersion: { increment: 1 } },
          });
          await this.redis.setUserTokenVersion(updatedUser.id, updatedUser.tokenVersion);
        }
      }
    });

    if (settlement.clientRefundKobo > 0) {
      await this.payments.triggerRefund({
        gateway: booking.paymentGateway as PaymentGateway,
        transactionReference: booking.referenceCode.replace('#', ''),
        amountKobo: settlement.clientRefundKobo,
        reason: settlement.ruleSummary,
      });
    }

    return { bookingId, status: nextState, settlement };
  }

  async submitReview(clientId: string, input: { bookingId: string; rating: number; comment: string }) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: input.bookingId },
      include: { barber: true },
    });
    if (!booking || booking.clientId !== clientId) {
      throw new NotFoundException('Booking not found.');
    }
    if (booking.status !== 'COMPLETED') {
      throw new BadRequestException('Only completed bookings can be reviewed.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.review.create({
        data: {
          bookingId: booking.id,
          barberId: booking.barberId,
          clientId,
          rating: input.rating,
          comment: input.comment,
        },
      });

      const agg = await tx.review.aggregate({
        where: { barberId: booking.barberId },
        _avg: { rating: true },
        _count: true,
      });

      const rollingRating = agg._avg.rating ?? input.rating;
      await tx.barberProfile.update({
        where: { id: booking.barberId },
        data: { rollingRating },
      });

      const policy = evaluateBarberRatingPolicy({
        rollingRating,
        completedJobsCount: booking.barber.completedJobsCount,
      });
      if (policy.shouldSuspend) {
        const suspended = await tx.user.update({
          where: { id: booking.barber.userId },
          data: { status: 'SUSPENDED', tokenVersion: { increment: 1 } },
        });
        await this.redis.setUserTokenVersion(suspended.id, suspended.tokenVersion);
      }
    });

    await this.analytics.logEvent({
      eventName: 'review_submitted',
      userId: clientId,
      bookingId: booking.id,
      city: booking.city,
    });

    return { submitted: true };
  }

  async flagDispute(actorUserId: string, bookingId: string, reason: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found.');
    assertBookingTransition(booking.status as BookingStatus, 'DISPUTED');

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'DISPUTED',
        disputeReason: reason,
        payoutStatus: 'FROZEN',
      },
    });
  }

  async logNoShow(
    actorUserId: string,
    bookingId: string,
    scenario: 'CLIENT_NO_SHOW' | 'BARBER_NO_SHOW',
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { barber: true },
    });
    if (!booking) throw new NotFoundException('Booking not found.');
    assertBookingTransition(booking.status as BookingStatus, 'NO_SHOW');

    const minutesPastStart = Math.max(0, (Date.now() - booking.slotStartAt.getTime()) / 60_000);
    const settlement = calculateCancellationSettlement({
      scenario,
      totalPaidKobo: booking.totalPaidKobo,
      commissionBps: booking.commissionBpsSnapshot,
      minutesPastStart: Math.max(21, minutesPastStart),
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: 'NO_SHOW',
          barberNetKobo: settlement.barberNetPayoutKobo,
          payoutStatus: settlement.barberNetPayoutKobo > 0 ? 'PENDING_CLEARANCE' : 'FROZEN',
          disputeReason: `${scenario} logged by ${actorUserId}`,
        },
      });

      if (settlement.issueBarberStrike) {
        await tx.barberStrike.create({
          data: {
            barberId: booking.barberId,
            bookingId: booking.id,
            reason: 'Barber no-show',
          },
        });
      }
    });

    if (settlement.clientRefundKobo > 0) {
      await this.payments.triggerRefund({
        gateway: booking.paymentGateway as PaymentGateway,
        transactionReference: booking.referenceCode.replace('#', ''),
        amountKobo: settlement.clientRefundKobo,
        reason: settlement.ruleSummary,
      });
    }

    return { bookingId, status: 'NO_SHOW', settlement };
  }

  async listClientBookings(clientId: string) {
    return this.prisma.booking.findMany({
      where: { clientId },
      include: {
        items: true,
        barber: { include: { user: { select: { fullName: true } } } },
        review: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  private async getBookingForBarberOrThrow(barberUserId: string, bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { barber: true },
    });
    if (!booking || booking.barber.userId !== barberUserId) {
      throw new ForbiddenException('Booking does not belong to this barber.');
    }
    return booking;
  }
}
