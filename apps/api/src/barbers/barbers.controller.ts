import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { barberKycSubmitSchema, nairaToKobo } from '@icutz/shared';
import { JwtAuthGuard } from '../auth/auth.guard';
import { Roles, type AuthenticatedUser } from '../auth/roles.decorator';
import { sanitizeBookingForBarber } from '../bookings/bookings.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { PaymentGatewayService } from '../payments/payment-gateway.service';
import { PrismaService } from '../prisma/prisma.service';

@Controller('barbers')
export class BarbersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentGateways: PaymentGatewayService,
  ) {}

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

    return this.prisma.barberProfile.upsert({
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
