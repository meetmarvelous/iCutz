import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { barberKycSubmitSchema, nairaToKobo } from '@icutz/shared';
import { JwtAuthGuard } from '../auth/auth.guard';
import { Roles, type AuthenticatedUser } from '../auth/roles.decorator';
import { sanitizeBookingForBarber } from '../bookings/bookings.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PaymentGatewayService } from '../payments/payment-gateway.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Controller('barbers')
export class BarbersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentGateways: PaymentGatewayService,
    private readonly storage: StorageService,
  ) {}

  @Get('catalog/services')
  async listActiveServices() {
    return this.prisma.serviceCatalog.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  @Get('catalog/cities')
  async listActiveCities() {
    return this.prisma.city.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  @Get(':id/slots')
  async getAvailableSlots(
    @Param('id') barberId: string,
    @Query('date') dateIso?: string,
  ) {
    const targetDate = dateIso ?? new Date().toISOString().slice(0, 10);
    const dayStart = new Date(`${targetDate}T00:00:00.000Z`);
    const dayEnd = new Date(`${targetDate}T23:59:59.999Z`);

    const activeBookings = await this.prisma.booking.findMany({
      where: {
        barberId,
        status: { in: ['PAYMENT_PENDING', 'PENDING_ACCEPTANCE', 'CONFIRMED', 'IN_PROGRESS'] },
        slotStartAt: { gte: dayStart, lte: dayEnd },
      },
      select: { slotStartAt: true, slotEndAt: true },
    });

    const hours = [10, 11.5, 14.5, 15.5, 17, 18.5];
    return hours.map((h) => {
      const whole = Math.floor(h);
      const mins = Math.round((h - whole) * 60);
      const start = new Date(`${targetDate}T${String(whole).padStart(2, '0')}:${String(mins).padStart(2, '0')}:00.000Z`);
      const end = new Date(start.getTime() + 45 * 60_000);
      const isBooked = activeBookings.some(
        (b) => b.slotStartAt < end && b.slotEndAt > start,
      );
      const period = whole >= 12 ? 'PM' : 'AM';
      const displayHour = whole > 12 ? whole - 12 : whole;
      return {
        id: `${barberId}-${targetDate}-${whole}-${mins}`,
        dateIso: targetDate,
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        displayTime: `${displayHour}:${String(mins).padStart(2, '0')} ${period}`,
        isBooked,
      };
    });
  }

  @Post('kyc/upload-url')
  @UseGuards(JwtAuthGuard)
  @Roles('BARBER_PENDING', 'BARBER_VERIFIED')
  getKycUploadUrl(
    @Req() req: { user: AuthenticatedUser },
    @Body() body: { fileName?: string },
  ) {
    const safeName = (body.fileName ?? 'gov-id.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectKey = `kyc/${req.user.userId}/${Date.now()}-${safeName}`;
    return {
      objectKey,
      uploadUrl: this.storage.createPresignedObjectUrl(objectKey, 'PUT', 300),
    };
  }

  @Put('schedule')
  @UseGuards(JwtAuthGuard)
  @Roles('BARBER_VERIFIED')
  async updateSchedule(
    @Req() req: { user: AuthenticatedUser },
    @Body()
    body: {
      isAvailableOnline?: boolean;
      weeklyHours?: Array<{ dayOfWeek: number; isOpen: boolean; startTime: string; endTime: string }>;
      blockedDates?: Array<{ date: string; label: string }>;
    },
  ) {
    const profile = await this.prisma.barberProfile.findUniqueOrThrow({
      where: { userId: req.user.userId },
    });

    if (typeof body.isAvailableOnline === 'boolean') {
      await this.prisma.barberProfile.update({
        where: { id: profile.id },
        data: { isAvailableOnline: body.isAvailableOnline },
      });
    }

    if (Array.isArray(body.weeklyHours)) {
      for (const rule of body.weeklyHours) {
        await this.prisma.availabilityRule.upsert({
          where: { barberId_dayOfWeek: { barberId: profile.id, dayOfWeek: rule.dayOfWeek } },
          create: {
            barberId: profile.id,
            dayOfWeek: rule.dayOfWeek,
            isOpen: rule.isOpen,
            startTime: rule.startTime,
            endTime: rule.endTime,
          },
          update: {
            isOpen: rule.isOpen,
            startTime: rule.startTime,
            endTime: rule.endTime,
          },
        });
      }
    }

    if (Array.isArray(body.blockedDates)) {
      await this.prisma.availabilityBlockOff.deleteMany({ where: { barberId: profile.id } });
      if (body.blockedDates.length > 0) {
        await this.prisma.availabilityBlockOff.createMany({
          data: body.blockedDates.map((b) => ({
            barberId: profile.id,
            startAt: new Date(`${b.date}T00:00:00.000Z`),
            endAt: new Date(`${b.date}T23:59:59.000Z`),
            reason: b.label,
          })),
        });
      }
    }

    return { updated: true };
  }

  @Get()
  async searchVerifiedBarbers(
    @Query('city') city?: string,
    @Query('neighbourhood') neighbourhood?: string,
    @Query('minRating') minRating?: string,
  ) {
    const barbers = await this.prisma.barberProfile.findMany({
      where: {
        kycStatus: 'APPROVED',
        isAvailableOnline: true,
        user: { status: 'ACTIVE', role: 'BARBER_VERIFIED' },
        city: { isActive: true, ...(city ? { name: city } : {}) },
        ...(neighbourhood ? { neighbourhood: { contains: neighbourhood, mode: 'insensitive' } } : {}),
        ...(minRating ? { rollingRating: { gte: Number(minRating) } } : {}),
      },
      include: {
        user: { select: { fullName: true } },
        city: true,
        services: { include: { service: true } },
      },
    });
    return barbers;
  }

  @Post('kyc')
  @UseGuards(JwtAuthGuard)
  @Roles('BARBER_PENDING', 'BARBER_VERIFIED')
  async submitKyc(
    @Req() req: { user: AuthenticatedUser },
    @Body(new ZodValidationPipe(barberKycSubmitSchema))
    body: {
      bio: string;
      city: string;
      neighbourhood: string;
      salonAddress: string;
      serviceRadiusKm: number;
      homeServiceSurchargeNgn: number;
      selectedServiceIds: string[];
      governmentIdType: 'NIN' | 'DRIVERS_LICENSE' | 'PASSPORT';
      governmentIdFileUri: string;
      bankCode: string;
      bankName: string;
      accountNumber: string;
    },
  ) {
    const resolved = await this.paymentGateways.resolveLocalBankAccount(
      body.bankCode,
      body.accountNumber,
    );
    const cityRecord = await this.prisma.city.findFirstOrThrow({ where: { name: body.city } });

    const profile = await this.prisma.barberProfile.upsert({
      where: { userId: req.user.userId },
      create: {
        userId: req.user.userId,
        bio: body.bio,
        cityId: cityRecord.id,
        neighbourhood: body.neighbourhood,
        salonAddress: body.salonAddress,
        serviceRadiusKm: body.serviceRadiusKm,
        homeServiceSurchargeKobo: nairaToKobo(body.homeServiceSurchargeNgn),
        kycStatus: 'PENDING_APPROVAL',
        govIdType: body.governmentIdType,
        govIdObjectKey: body.governmentIdFileUri,
        bankCode: body.bankCode,
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountNameVerified: resolved.accountName,
      },
      update: {
        bio: body.bio,
        neighbourhood: body.neighbourhood,
        salonAddress: body.salonAddress,
        serviceRadiusKm: body.serviceRadiusKm,
        homeServiceSurchargeKobo: nairaToKobo(body.homeServiceSurchargeNgn),
        kycStatus: 'PENDING_APPROVAL',
        rejectionReason: null,
        govIdType: body.governmentIdType,
        govIdObjectKey: body.governmentIdFileUri,
        bankCode: body.bankCode,
        bankName: body.bankName,
        accountNumber: body.accountNumber,
        accountNameVerified: resolved.accountName,
      },
    });

    await this.prisma.barberService.deleteMany({ where: { barberId: profile.id } });
    if (body.selectedServiceIds.length > 0) {
      await this.prisma.barberService.createMany({
        data: body.selectedServiceIds.map((serviceId) => ({
          barberId: profile.id,
          serviceId,
        })),
        skipDuplicates: true,
      });
    }

    return profile;
  }

  @Get('studio/requests')
  @UseGuards(JwtAuthGuard)
  @Roles('BARBER_VERIFIED')
  async getStudioBookings(@Req() req: { user: AuthenticatedUser }) {
    const profile = await this.prisma.barberProfile.findUniqueOrThrow({
      where: { userId: req.user.userId },
    });
    const list = await this.prisma.booking.findMany({
      where: { barberId: profile.id },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((b) => sanitizeBookingForBarber(b));
  }
}
