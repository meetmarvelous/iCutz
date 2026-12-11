import { Body, Controller, Headers, HttpCode, Post, Req, UnauthorizedException } from '@nestjs/common';
import { BookingsService } from '../bookings/bookings.service';
import { PaymentGatewayService } from './payment-gateway.service';

@Controller('webhooks')
export class WebhooksController {
  constructor(
    private readonly paymentGateways: PaymentGatewayService,
    private readonly bookingsService: BookingsService,
  ) {}

  @Post('paystack')
  @HttpCode(200)
  async handlePaystackWebhook(
    @Req() req: { rawBody?: Buffer },
    @Headers('x-paystack-signature') signature: string | undefined,
    @Body() payload: { event?: string; data?: { reference?: string } },
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(payload);
    if (!this.paymentGateways.verifyPaystackSignature(raw, signature)) {
      throw new UnauthorizedException('Invalid Paystack webhook signature.');
    }

    if (payload.event === 'charge.success' && payload.data?.reference) {
      await this.bookingsService.confirmPaymentFromWebhook(payload.data.reference, payload);
    }

    return { received: true };
  }

  @Post('flutterwave')
  @HttpCode(200)
  async handleFlutterwaveWebhook(
    @Headers('verif-hash') verifHash: string | undefined,
    @Body() payload: { event?: string; data?: { tx_ref?: string; status?: string } },
  ) {
    if (!this.paymentGateways.verifyFlutterwaveHash(verifHash)) {
      throw new UnauthorizedException('Invalid Flutterwave webhook signature.');
    }

    if (
      payload.event === 'charge.completed' &&
      payload.data?.status === 'successful' &&
      payload.data.tx_ref
    ) {
      await this.bookingsService.confirmPaymentFromWebhook(payload.data.tx_ref, payload);
    }

    return { received: true };
  }
}
