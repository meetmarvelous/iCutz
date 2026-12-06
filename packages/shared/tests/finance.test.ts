import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingPricing,
  calculateCancellationSettlement,
  evaluateBarberRatingPolicy,
  evaluateBarberStrikePolicy,
  sumServiceDurationsMinutes,
} from '../src/finance';
import { formatNairaFromKobo, formatSpacedPin, nairaToKobo } from '../src/formatters';

describe('Financial and policy calculations', () => {
  it('computes itemized pricing and 15% commission accurately in kobo', () => {
    const result = calculateBookingPricing({
      servicePricesKobo: [nairaToKobo(7000)],
      deliveryMode: 'HOME',
      homeServiceSurchargeKobo: nairaToKobo(1500),
      commissionBps: 1500,
    });

    assert.equal(result.serviceBaseTotalKobo, 700_000);
    assert.equal(result.homeServiceFeeKobo, 150_000);
    assert.equal(result.totalPaidKobo, 850_000);
    assert.equal(result.platformCommissionKobo, 127_500);
    assert.equal(result.barberNetKobo, 722_500);
    assert.equal(formatNairaFromKobo(result.barberNetKobo), '₦7,225');
  });

  it('applies exact PRD cancellation matrix splits', () => {
    const total = nairaToKobo(10000);

    const earlyCancel = calculateCancellationSettlement({
      scenario: 'CLIENT_CANCEL',
      totalPaidKobo: total,
      commissionBps: 1500,
      hoursBeforeSlot: 6,
    });
    assert.equal(earlyCancel.clientRefundPct, 100);
    assert.equal(earlyCancel.clientRefundKobo, total);
    assert.equal(earlyCancel.barberNetPayoutKobo, 0);

    const lateCancel = calculateCancellationSettlement({
      scenario: 'CLIENT_CANCEL',
      totalPaidKobo: total,
      commissionBps: 1500,
      hoursBeforeSlot: 2,
    });
    assert.equal(lateCancel.clientRefundPct, 80);
    assert.equal(lateCancel.clientRefundKobo, nairaToKobo(8000));
    assert.equal(lateCancel.barberGrossShareKobo, nairaToKobo(2000));
    assert.equal(lateCancel.barberNetPayoutKobo, nairaToKobo(1700));

    const clientNoShow = calculateCancellationSettlement({
      scenario: 'CLIENT_NO_SHOW',
      totalPaidKobo: total,
      commissionBps: 1500,
      minutesPastStart: 25,
    });
    assert.equal(clientNoShow.clientRefundPct, 0);
    assert.equal(clientNoShow.barberGrossShareKobo, nairaToKobo(8000));
    assert.equal(clientNoShow.barberNetPayoutKobo, nairaToKobo(6800));
    assert.equal(clientNoShow.escalateAdminReview, true);

    const barberCancel = calculateCancellationSettlement({
      scenario: 'BARBER_CANCEL',
      totalPaidKobo: total,
      commissionBps: 1500,
    });
    assert.equal(barberCancel.clientRefundPct, 100);
    assert.equal(barberCancel.issueBarberStrike, true);
  });

  it('enforces 3-strike and <3.8 rating suspension rules', () => {
    assert.deepEqual(evaluateBarberStrikePolicy(2), { shouldSuspend: false, suspensionDays: 0 });
    assert.deepEqual(evaluateBarberStrikePolicy(3), { shouldSuspend: true, suspensionDays: 7 });

    assert.equal(evaluateBarberRatingPolicy({ rollingRating: 3.7, completedJobsCount: 4 }).shouldSuspend, false);
    assert.equal(evaluateBarberRatingPolicy({ rollingRating: 3.7, completedJobsCount: 5 }).shouldSuspend, true);
    assert.equal(evaluateBarberRatingPolicy({ rollingRating: 3.8, completedJobsCount: 10 }).shouldSuspend, false);
  });

  it('sums service durations and formats PINs cleanly', () => {
    assert.equal(sumServiceDurationsMinutes([30, 20]), 50);
    assert.equal(formatSpacedPin('4829'), '4 8 2 9');
  });
});
