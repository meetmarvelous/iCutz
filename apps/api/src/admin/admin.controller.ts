import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { adminDisputeResolutionSchema, type PaymentGateway } from '@icutz/shared';
import { JwtAuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PaymentGatewayService } from '../payments/payment-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';
import { StorageService } from '../storage/storage.service';

@Controller('admin')
@UseGuards(JwtAuthGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly storage: StorageService,
    private readonly payments: PaymentGatewayService,
  ) {}

  @Get('kyc/queue')
  async getKycQueue() {
    const items = await this.prisma.barberProfile.findMany({
      where: { kycStatus: { in: ['PENDING_APPROVAL', 'REJECTED'] } },
      include: { user: { select: { fullName: true, email: true, phoneE164: true } }, city: true },
    });
    return items.map((item) => ({
      ...item,
      govIdSignedUrl: item.govIdObjectKey
        ? this.storage.createSignedKycUrl(item.govIdObjectKey)
        : null,
    }));
  }

  @Post('kyc/:barberId/approve')
  async approveBarber(@Param('barberId') barberId: string) {
    return this.prisma.$transaction(async (tx) => {
      const profile = await tx.barberProfile.update({
        where: { id: barberId },
        data: { kycStatus: 'APPROVED', rejectionReason: null },
      });
      await tx.user.update({
        where: { id: profile.userId },
        data: { role: 'BARBER_VERIFIED' },
      });
      return profile;
    });
  }

  @Post('kyc/:barberId/reject')
  async rejectBarber(@Param('barberId') barberId: string, @Body() body: { reason: string }) {
    return this.prisma.barberProfile.update({
      where: { id: barberId },
      data: { kycStatus: 'REJECTED', rejectionReason: body.reason },
    });
  }

  @Post('users/:userId/suspend')
  async suspendUser(@Param('userId') userId: string) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'SUSPENDED', tokenVersion: { increment: 1 } },
    });
    await this.redis.setUserTokenVersion(user.id, user.tokenVersion);
    return { userId: user.id, status: user.status };
  }

  @Post('users/:userId/unsuspend')
  async unsuspendUser(@Param('userId') userId: string) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { status: 'ACTIVE' },
    });
  }

  @Post('disputes/:bookingId/resolve')
  async resolveDispute(
    @Param('bookingId') bookingId: string,
    @Body(new ZodValidationPipe(adminDisputeResolutionSchema))
    body: { decision: 'RESOLVED_REFUND' | 'RESOLVED_PAYOUT'; refundPercentage: number; adminNote: string },
  ) {
    const booking = await this.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    const refundKobo =
      body.decision === 'RESOLVED_REFUND'
        ? Math.round((booking.totalPaidKobo * body.refundPercentage) / 100)
        : 0;

    if (refundKobo > 0) {
      await this.payments.triggerRefund({
        gateway: booking.paymentGateway as PaymentGateway,
        transactionReference: booking.referenceCode.replace('#', ''),
        amountKobo: refundKobo,
        reason: body.adminNote,
      });
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: body.decision,
        disputeResolutionNote: body.adminNote,
        payoutStatus: body.decision === 'RESOLVED_PAYOUT' ? 'CLEARED' : 'FROZEN',
      },
    });
  }

  @Post('payouts/settle-batch')
  async markPayoutBatchPaid(@Body() body: { barberId: string; adminUserId: string }) {
    const cleared = await this.prisma.booking.findMany({
      where: { barberId: body.barberId, payoutStatus: 'CLEARED' },
    });
    const totalKobo = cleared.reduce((sum, b) => sum + b.barberNetKobo, 0);

    return this.prisma.$transaction(async (tx) => {
      const batch = await tx.payoutBatch.create({
        data: {
          referenceCode: `BATCH-${Date.now()}`,
          totalKobo,
          markedPaidByAdmin: body.adminUserId,
        },
      });
      await tx.booking.updateMany({
        where: { id: { in: cleared.map((b) => b.id) } },
        data: { payoutStatus: 'PAID', payoutBatchId: batch.id },
      });
      return batch;
    });
  }
}
