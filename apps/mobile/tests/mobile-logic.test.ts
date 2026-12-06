import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyOtpBackspace, sanitizeOtpDigits } from '../src/lib/otp-helpers';
import {
  buildPendingAcceptanceBooking,
  transitionAcceptBooking,
  transitionClientCancel,
  transitionCompleteService,
  transitionDeclineBooking,
  transitionFlagDispute,
  transitionStartServiceWithPin,
} from '../src/lib/booking-actions';
import { MOCK_BARBERS, MOCK_SERVICES } from '../src/data/mock-data';

describe('Mobile OTP and keyboard backspace helpers', () => {
  it('sanitizes pasted/typed digits and handles backspace cleanly', () => {
    assert.equal(sanitizeOtpDigits('48a2b91099', 6), '482910');
    assert.equal(applyOtpBackspace('482910'), '48291');
    assert.equal(applyOtpBackspace('4'), '');
    assert.equal(applyOtpBackspace(''), '');
  });
});

describe('Mobile booking flow and PIN enforcement', () => {
  it('creates booking, enforces 4-digit check-in PIN, and completes service', () => {
    const barber = MOCK_BARBERS[0];
    const draft = buildPendingAcceptanceBooking({
      clientId: 'client-1',
      clientName: 'Dapo Oluwaseun',
      barber,
      services: [MOCK_SERVICES[0], MOCK_SERVICES[1]],
      slotStartIso: '2026-12-07T14:30:00.000Z',
      deliveryMode: 'HOME',
      homeStreetAddress: '14 Admiralty Way',
      homeLandmark: 'Opposite Mega Chicken',
      paymentGateway: 'PAYSTACK',
    });

    assert.equal(draft.status, 'PENDING_ACCEPTANCE');
    assert.equal(draft.totalDurationMinutes, 50);
    assert.equal(draft.totalPaidKobo, 900_000);
    assert.equal(draft.checkInPin?.length, 4);

    const accepted = transitionAcceptBooking(draft);
    assert.equal(accepted.status, 'CONFIRMED');

    assert.throws(() => transitionStartServiceWithPin(accepted, '0000'));

    const inProgress = transitionStartServiceWithPin(accepted, accepted.checkInPin!);
    assert.equal(inProgress.status, 'IN_PROGRESS');

    const completed = transitionCompleteService(inProgress);
    assert.equal(completed.status, 'COMPLETED');

    const disputed = transitionFlagDispute(completed, 'Service incomplete');
    assert.equal(disputed.status, 'DISPUTED');
  });

  it('handles decline and client cancellation refund rule summaries', () => {
    const barber = MOCK_BARBERS[0];
    const draft = buildPendingAcceptanceBooking({
      clientId: 'client-1',
      clientName: 'Dapo',
      barber,
      services: [MOCK_SERVICES[2]],
      slotStartIso: '2026-12-07T14:30:00.000Z',
      deliveryMode: 'SALON',
      paymentGateway: 'FLUTTERWAVE',
    });

    const declined = transitionDeclineBooking(draft, 'Schedule conflict');
    assert.equal(declined.status, 'DECLINED');
    assert.equal(declined.rejectionReason, 'Schedule conflict');

    const cancelled = transitionClientCancel(draft, 2);
    assert.equal(cancelled.updated.status, 'CANCELLED_BY_CLIENT');
    assert.match(cancelled.refundSummary, /80% client refund/);
  });
});
