import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nairaToKobo } from '@icutz/shared';
import { buildPayoutBatchCsv, getBookingStatusBadgeClass } from '../src/lib/admin-helpers';

describe('Admin helpers', () => {
  it('formats cleared payout batch CSV with masked Excel account prefix', () => {
    const csv = buildPayoutBatchCsv([
      {
        id: 'p1',
        barberId: 'barber-tunde',
        barberName: 'Tunde Adeyemi',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        clearedJobsCount: 6,
        pendingJobsCount: 1,
        clearedNetKobo: nairaToKobo(41225),
        pendingClearanceKobo: nairaToKobo(7225),
        status: 'CLEARED',
      },
    ]);

    assert.match(csv, /Barber ID,Barber Name/);
    assert.match(csv, /Tunde Adeyemi/);
    assert.match(csv, /₦41,225/);
  });

  it('assigns semantic classes for booking states', () => {
    assert.match(getBookingStatusBadgeClass('CONFIRMED'), /bg-primary/);
    assert.match(getBookingStatusBadgeClass('DISPUTED'), /bg-error/);
    assert.match(getBookingStatusBadgeClass('PENDING_ACCEPTANCE'), /bg-accent-container/);
  });
});
