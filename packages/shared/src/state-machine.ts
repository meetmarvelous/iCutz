import type { BookingStatus } from './types';

export const ACTIVE_SLOT_LOCK_STATUSES: readonly BookingStatus[] = [
  'PAYMENT_PENDING',
  'PENDING_ACCEPTANCE',
  'CONFIRMED',
  'IN_PROGRESS',
] as const;

export const TERMINAL_BOOKING_STATUSES: readonly BookingStatus[] = [
  'PAYMENT_FAILED',
  'EXPIRED',
  'DECLINED',
  'AUTO_EXPIRED',
  'CANCELLED_BY_CLIENT',
  'CANCELLED_BY_BARBER',
  'NO_SHOW',
  'RESOLVED_REFUND',
  'RESOLVED_PAYOUT',
] as const;

export const ALLOWED_BOOKING_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  PAYMENT_PENDING: ['PENDING_ACCEPTANCE', 'PAYMENT_FAILED', 'EXPIRED'],
  PAYMENT_FAILED: [],
  EXPIRED: [],
  PENDING_ACCEPTANCE: ['CONFIRMED', 'DECLINED', 'AUTO_EXPIRED', 'CANCELLED_BY_CLIENT'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED_BY_CLIENT', 'CANCELLED_BY_BARBER', 'NO_SHOW', 'DISPUTED'],
  DECLINED: [],
  AUTO_EXPIRED: [],
  IN_PROGRESS: ['COMPLETED', 'DISPUTED'],
  COMPLETED: ['DISPUTED'],
  DISPUTED: ['RESOLVED_REFUND', 'RESOLVED_PAYOUT'],
  CANCELLED_BY_CLIENT: [],
  CANCELLED_BY_BARBER: [],
  NO_SHOW: [],
  RESOLVED_REFUND: [],
  RESOLVED_PAYOUT: [],
};

export function canTransitionBookingStatus(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_BOOKING_TRANSITIONS[from].includes(to);
}

export function assertBookingTransition(from: BookingStatus, to: BookingStatus): void {
  if (!canTransitionBookingStatus(from, to)) {
    throw new Error(`Invalid booking state transition: ${from} -> ${to}`);
  }
}

export function isTerminalBookingStatus(status: BookingStatus): boolean {
  return TERMINAL_BOOKING_STATUSES.includes(status);
}

export function isSlotLockedStatus(status: BookingStatus): boolean {
  return ACTIVE_SLOT_LOCK_STATUSES.includes(status);
}

const ADDRESS_VISIBLE_STATUSES: readonly BookingStatus[] = [
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'DISPUTED',
  'RESOLVED_REFUND',
  'RESOLVED_PAYOUT',
];

/**
 * Client exact home address remains hidden from barbers until booking is CONFIRMED.
 */
export function shouldRevealHomeAddress(status: BookingStatus): boolean {
  return ADDRESS_VISIBLE_STATUSES.includes(status);
}
