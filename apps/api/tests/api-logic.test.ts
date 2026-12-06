import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { sanitizeBookingForBarber } from '../src/bookings/bookings.service';
import { PaymentGatewayService } from '../src/payments/payment-gateway.service';
import { StorageService } from '../src/storage/storage.service';

describe('API privacy, payments, and signed storage security', () => {
  it('masks client home address before booking reaches CONFIRMED', () => {
    const pending = sanitizeBookingForBarber({
      id: 'b1',
      status: 'PENDING_ACCEPTANCE',
      homeStreetAddress: '14 Admiralty Way, Lekki Phase 1',
      homeLandmark: 'Opposite Mega Chicken',
    });
    assert.equal(pending.homeStreetAddress, null);
    assert.equal(pending.homeLandmark, null);

    const confirmed = sanitizeBookingForBarber({
      id: 'b1',
      status: 'CONFIRMED',
      homeStreetAddress: '14 Admiralty Way, Lekki Phase 1',
      homeLandmark: 'Opposite Mega Chicken',
    });
    assert.equal(confirmed.homeStreetAddress, '14 Admiralty Way, Lekki Phase 1');
    assert.equal(confirmed.homeLandmark, 'Opposite Mega Chicken');
  });

  it('verifies Paystack HMAC SHA-512 and Flutterwave webhook signatures', () => {
    const gateway = new PaymentGatewayService();
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'ICZ-100' } });
    const secret = process.env.PAYSTACK_SECRET_KEY ?? 'sk_test_replace';
    const validSig = createHmac('sha512', secret).update(body).digest('hex');

    assert.equal(gateway.verifyPaystackSignature(body, validSig), true);
    assert.equal(gateway.verifyPaystackSignature(body, 'bad-sig'), false);

    assert.equal(gateway.verifyFlutterwaveHash('replace-with-webhook-hash'), true);
    assert.equal(gateway.verifyFlutterwaveHash('wrong-hash'), false);
  });

  it('issues and validates short-lived signed KYC ID URLs', () => {
    const storage = new StorageService();
    const url = storage.createSignedKycUrl('kyc/barber-1/nin.jpg', 300);
    const parsed = new URL(url);
    const expires = Number(parsed.searchParams.get('expires'));
    const sig = parsed.searchParams.get('sig') ?? '';

    assert.equal(storage.verifySignedKycUrl('kyc/barber-1/nin.jpg', expires, sig), true);
    assert.equal(storage.verifySignedKycUrl('kyc/barber-2/nin.jpg', expires, sig), false);
    assert.equal(storage.verifySignedKycUrl('kyc/barber-1/nin.jpg', expires - 1000, sig), false);
  });

  it('bootstraps NestJS AppModule IoC container cleanly', async () => {
    process.env.SKIP_DB_CONNECT = '1';
    process.env.SKIP_REDIS_CONNECT = '1';
    const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
    assert.ok(app);
    await app.close();
  });
});
