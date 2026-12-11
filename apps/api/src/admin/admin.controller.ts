import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { adminDisputeResolutionSchema, nairaToKobo, type PaymentGateway } from '@icutz/shared';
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

  @Get('overview')
  async getOverview() {
    const [completedAgg, pendingKycCount, totalBookings, completedBookings] = await Promise.all([
      this.prisma.booking.aggregate({
        where: { status: 'COMPLETED' },
        _sum: { totalPaidKobo: true, platformCommissionKobo: true },
      }),
      this.prisma.barberProfile.count({ where: { kycStatus: 'PENDING_APPROVAL' } }),
      this.prisma.booking.count(),
      this.prisma.booking.count({ where: { status: 'COMPLETED' } }),
    ]);

    return {
      gmvKobo: completedAgg._sum.totalPaidKobo ?? 0,
      platformRevenueKobo: completedAgg._sum.platformCommissionKobo ?? 0,
      pendingKycCount,
      bookingSuccessRatePct:
        totalBookings > 0 ? Number(((completedBookings / totalBookings) * 100).toFixed(1)) : 100,
    };
  }

  @Get('bookings')
  async listBookings(@Query('status') status?: string, @Query('city') city?: string) {
    return this.prisma.booking.findMany({
      where: {
        ...(status && status !== 'ALL' ? { status: status as never } : {}),
        ...(city && city !== 'ALL' ? { city } : {}),
      },
      include: {
        client: { select: { fullName: true } },
        barber: { include: { user: { select: { fullName: true } } } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  @Get('services')
  async listServices() {
    return this.prisma.serviceCatalog.findMany({ orderBy: { createdAt: 'asc' } });
  }

  @Post('services')
  async upsertService(
    @Body()
    body: {
      id?: string;
      name: string;
      category: string;
      description?: string;
      basePriceKobo: number;
      durationMinutes: number;
      isActive?: boolean;
    },
  ) {
    if (body.id) {
      return this.prisma.serviceCatalog.update({
        where: { id: body.id },
        data: {
          name: body.name,
          category: body.category,
          description: body.description ?? body.name,
          basePriceKobo: body.basePriceKobo,
          durationMinutes: body.durationMinutes,
          isActive: body.isActive ?? true,
        },
      });
    }
    return this.prisma.serviceCatalog.create({
      data: {
        name: body.name,
        category: body.category,
        description: body.description ?? body.name,
        basePriceKobo: body.basePriceKobo,
        durationMinutes: body.durationMinutes,
        isActive: body.isActive ?? true,
      },
    });
  }

  @Patch('settings/commission')
  async updateGlobalCommission(@Body() body: { globalCommissionBps: number }) {
    return this.prisma.platformSetting.upsert({
      where: { id: 'global' },
      create: { id: 'global', globalCommissionBps: body.globalCommissionBps },
      update: { globalCommissionBps: body.globalCommissionBps },
    });
  }

  @Get('cities')
  async listCities() {
    return this.prisma.city.findMany({ orderBy: { name: 'asc' } });
  }

  @Post('cities')
  async createCity(
    @Body() body: { name: string; areas: string[]; defaultHomeFeeNgn?: number },
  ) {
    return this.prisma.city.create({
      data: {
        name: body.name.trim(),
        areas: body.areas,
        isActive: true,
        defaultHomeSurchargeKobo: nairaToKobo(body.defaultHomeFeeNgn ?? 1500),
      },
    });
  }

  @Patch('cities/:id/toggle')
  async toggleCity(@Param('id') id: string) {
    const city = await this.prisma.city.findUniqueOrThrow({ where: { id } });
    return this.prisma.city.update({
      where: { id },
      data: { isActive: !city.isActive },
    });
  }

  @Get('users')
  async listUsers() {
    return this.prisma.user.findMany({
      include: {
        barberProfile: {
          include: { strikes: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  @Patch('users/:barberProfileId/commission')
  async setBarberCommissionOverride(
    @Param('barberProfileId') barberProfileId: string,
    @Body() body: { commissionOverrideBps: number | null },
  ) {
    return this.prisma.barberProfile.update({
      where: { id: barberProfileId },
      data: { commissionOverrideBps: body.commissionOverrideBps },
    });
  }

  @Get('payouts')
  async listPayoutLedger() {
    const barbers = await this.prisma.barberProfile.findMany({
      where: { kycStatus: 'APPROVED' },
      include: {
        user: { select: { fullName: true } },
        bookings: {
          where: { status: 'COMPLETED' },
          select: { barberNetKobo: true, payoutStatus: true },
        },
      },
    });

    return barbers.map((barber) => {
      const cleared = barber.bookings.filter((b) => b.payoutStatus === 'CLEARED');
      const pending = barber.bookings.filter((b) => b.payoutStatus === 'PENDING_CLEARANCE');
      return {
        id: `pay-${barber.id}`,
        barberId: barber.id,
        barberName: barber.user.fullName,
        bankName: barber.bankName ?? 'Unset',
        accountNumber: barber.accountNumber ?? '—',
        clearedJobsCount: cleared.length,
        pendingJobsCount: pending.length,
        clearedNetKobo: cleared.reduce((s, b) => s + b.barberNetKobo, 0),
        pendingClearanceKobo: pending.reduce((s, b) => s + b.barberNetKobo, 0),
        status: cleared.length > 0 ? 'CLEARED' : 'PAID',
      };
    });
  }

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
