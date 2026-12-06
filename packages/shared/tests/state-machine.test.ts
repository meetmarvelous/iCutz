import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertBookingTransition,
  canTransitionBookingStatus,
  isSlotLockedStatus,
  isTerminalBookingStatus,
  shouldRevealHomeAddress,
} from '../src/state-machine';

describe('Booking state machine', () => {
  it('enforces valid forward lifecycle transitions', () => {
    assert.equal(canTransitionBookingStatus('PAYMENT_PENDING', 'PENDING_ACCEPTANCE'), true);
    assert.equal(canTransitionBookingStatus('PENDING_ACCEPTANCE', 'CONFIRMED'), true);
    assert.equal(canTransitionBookingStatus('CONFIRMED', 'IN_PROGRESS'), true);
    assert.equal(canTransitionBookingStatus('IN_PROGRESS', 'COMPLETED'), true);
    assert.equal(canTransitionBookingStatus('COMPLETED', 'DISPUTED'), true);
    assert.equal(canTransitionBookingStatus('DISPUTED', 'RESOLVED_REFUND'), true);
    assert.equal(canTransitionBookingStatus('DISPUTED', 'RESOLVED_PAYOUT'), true);
  });

  it('rejects illegal transitions and terminal exits', () => {
    assert.equal(canTransitionBookingStatus('PAYMENT_PENDING', 'CONFIRMED'), false);
    assert.equal(canTransitionBookingStatus('PENDING_ACCEPTANCE', 'COMPLETED'), false);
    assert.equal(canTransitionBookingStatus('DECLINED', 'CONFIRMED'), false);
    assert.equal(canTransitionBookingStatus('AUTO_EXPIRED', 'CONFIRMED'), false);
    assert.throws(() => assertBookingTransition('PAYMENT_PENDING', 'IN_PROGRESS'));
  });

  it('correctly tracks slot locking and terminal states', () => {
    assert.equal(isSlotLockedStatus('PAYMENT_PENDING'), true);
    assert.equal(isSlotLockedStatus('PENDING_ACCEPTANCE'), true);
    assert.equal(isSlotLockedStatus('CONFIRMED'), true);
    assert.equal(isSlotLockedStatus('DECLINED'), false);
    assert.equal(isTerminalBookingStatus('AUTO_EXPIRED'), true);
    assert.equal(isTerminalBookingStatus('CONFIRMED'), false);
  });

  it('masks client home address until booking reaches CONFIRMED', () => {
    assert.equal(shouldRevealHomeAddress('PAYMENT_PENDING'), false);
    assert.equal(shouldRevealHomeAddress('PENDING_ACCEPTANCE'), false);
    assert.equal(shouldRevealHomeAddress('DECLINED'), false);
    assert.equal(shouldRevealHomeAddress('CONFIRMED'), true);
    assert.equal(shouldRevealHomeAddress('IN_PROGRESS'), true);
  });
});
