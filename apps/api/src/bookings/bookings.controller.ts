import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import {
  checkInPinSchema,
  createBookingSchema,
  submitReviewSchema,
  type PaymentGateway,
  type ServiceDeliveryMode,
} from '@icutz/shared';
import { JwtAuthGuard } from '../auth/auth.guard';
import { Roles, type AuthenticatedUser } from '../auth/roles.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { BookingsService } from './bookings.service';

@Controller('bookings')
@UseGuards(JwtAuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get('my')
  @Roles('CLIENT')
  listMyBookings(@Req() req: { user: AuthenticatedUser }) {
    return this.bookingsService.listClientBookings(req.user.userId);
  }

  @Post('checkout')
  @Roles('CLIENT')
  createCheckout(
    @Req() req: { user: AuthenticatedUser },
    @Body(new ZodValidationPipe(createBookingSchema))
    body: {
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
    return this.bookingsService.createCheckout(req.user.userId, body);
  }

  @Post(':id/accept')
  @Roles('BARBER_VERIFIED')
  acceptBooking(@Req() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.bookingsService.barberAccept(req.user.userId, id);
  }

  @Post(':id/decline')
  @Roles('BARBER_VERIFIED')
  declineBooking(
    @Req() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.bookingsService.barberDecline(req.user.userId, id, body.reason || 'Unavailable');
  }

  @Post(':id/start')
  @Roles('BARBER_VERIFIED')
  startService(
    @Req() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(checkInPinSchema)) body: { pin: string },
  ) {
    return this.bookingsService.startServiceWithPin(req.user.userId, id, body.pin);
  }

  @Post(':id/complete')
  @Roles('BARBER_VERIFIED')
  completeService(@Req() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    return this.bookingsService.completeService(req.user.userId, id);
  }

  @Post(':id/cancel')
  @Roles('CLIENT', 'BARBER_VERIFIED')
  cancelBooking(@Req() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    const scenario = req.user.role === 'CLIENT' ? 'CLIENT_CANCEL' : 'BARBER_CANCEL';
    return this.bookingsService.cancelBooking(req.user.userId, id, scenario);
  }

  @Post(':id/no-show')
  @Roles('CLIENT', 'BARBER_VERIFIED')
  logNoShow(@Req() req: { user: AuthenticatedUser }, @Param('id') id: string) {
    const scenario = req.user.role === 'BARBER_VERIFIED' ? 'CLIENT_NO_SHOW' : 'BARBER_NO_SHOW';
    return this.bookingsService.logNoShow(req.user.userId, id, scenario);
  }

  @Post(':id/dispute')
  @Roles('CLIENT', 'BARBER_VERIFIED')
  flagDispute(
    @Req() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body() body: { reason: string },
  ) {
    return this.bookingsService.flagDispute(req.user.userId, id, body.reason);
  }

  @Post(':id/review')
  @Roles('CLIENT')
  submitReview(
    @Req() req: { user: AuthenticatedUser },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(submitReviewSchema))
    body: { bookingId: string; rating: number; comment: string },
  ) {
    return this.bookingsService.submitReview(req.user.userId, { ...body, bookingId: id });
  }
}
