import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  barberKycSubmitSchema,
  checkInPinSchema,
  createBookingSchema,
  otpVerifySchema,
  submitReviewSchema,
} from '../src/schemas';

describe('Shared validation schemas', () => {
  it('validates 6-digit OTP codes and Nigerian phone numbers', () => {
    const valid = otpVerifySchema.safeParse({ phone: '803 456 7890', code: '482910' });
    assert.equal(valid.success, true);

    const invalidOtp = otpVerifySchema.safeParse({ phone: '8034567890', code: '123' });
    assert.equal(invalidOtp.success, false);
  });

  it('requires street address and landmark only for HOME service bookings', () => {
    const salon = createBookingSchema.safeParse({
      barberId: 'barber-1',
      serviceIds: ['svc-1'],
      slotStartIso: '2026-12-06T14:30:00.000Z',
      deliveryMode: 'SALON',
      idempotencyKey: 'idem-12345678',
    });
    assert.equal(salon.success, true);

    const missingAddress = createBookingSchema.safeParse({
      barberId: 'barber-1',
      serviceIds: ['svc-1'],
      slotStartIso: '2026-12-06T14:30:00.000Z',
      deliveryMode: 'HOME',
      idempotencyKey: 'idem-12345678',
    });
    assert.equal(missingAddress.success, false);

    const completeHome = createBookingSchema.safeParse({
      barberId: 'barber-1',
      serviceIds: ['svc-1'],
      slotStartIso: '2026-12-06T14:30:00.000Z',
      deliveryMode: 'HOME',
      homeStreetAddress: '14 Admiralty Way, Lekki Phase 1',
      homeLandmark: 'Opposite Mega Chicken',
      idempotencyKey: 'idem-12345678',
    });
    assert.equal(completeHome.success, true);
  });

  it('validates 4-digit check-in PIN, review bounds, and 10-digit bank account', () => {
    assert.equal(checkInPinSchema.safeParse({ pin: '4829' }).success, true);
    assert.equal(checkInPinSchema.safeParse({ pin: '48' }).success, false);
    assert.equal(submitReviewSchema.safeParse({ bookingId: 'b1', rating: 5, comment: 'Clean fade!' }).success, true);
    assert.equal(submitReviewSchema.safeParse({ bookingId: 'b1', rating: 6, comment: 'Too high' }).success, false);
    assert.equal(
      barberKycSubmitSchema.safeParse({
        bio: 'Master barber specializing in skin fades and beard sculpting.',
        city: 'Lagos',
        neighbourhood: 'Lekki Phase 1',
        salonAddress: '22 Admiralty Way, Lekki Phase 1',
        serviceRadiusKm: 10,
        homeServiceSurchargeNgn: 1500,
        selectedServiceIds: ['svc-haircut'],
        governmentIdType: 'NIN',
        governmentIdFileUri: 'file://id-card.jpg',
        bankCode: '058',
        bankName: 'GTBank',
        accountNumber: '0123456789',
      }).success,
      true,
    );
  });
});
