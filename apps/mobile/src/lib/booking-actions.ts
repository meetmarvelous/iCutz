import {
  assertBookingTransition,
  calculateBookingPricing,
  calculateCancellationSettlement,
  nairaToKobo,
  sumServiceDurationsMinutes,
  type BarberPublicProfile,
  type BookingRecord,
  type PaymentGateway,
  type ServiceCatalogItem,
  type ServiceDeliveryMode,
} from '@icutz/shared';

export interface CreateBookingDraftInput {
  clientId: string;
  clientName: string;
  barber: BarberPublicProfile;
  services: ServiceCatalogItem[];
  slotStartIso: string;
  deliveryMode: ServiceDeliveryMode;
  homeStreetAddress?: string;
  homeLandmark?: string;
  paymentGateway: PaymentGateway;
  commissionBps?: number;
}

export function buildPendingAcceptanceBooking(input: CreateBookingDraftInput): BookingRecord {
  const commissionBps = input.commissionBps ?? 1500;
  const pricing = calculateBookingPricing({
    servicePricesKobo: input.services.map((s) => s.basePriceKobo),
    deliveryMode: input.deliveryMode,
    homeServiceSurchargeKobo: input.barber.homeServiceSurchargeKobo,
    commissionBps,
  });

  const totalDurationMinutes = Math.max(
    15,
    sumServiceDurationsMinutes(input.services.map((s) => s.durationMinutes)),
  );
  const startMs = new Date(input.slotStartIso).getTime();
  const slotEndIso = new Date(startMs + totalDurationMinutes * 60_000).toISOString();
  const pin = String(Math.floor(1000 + Math.random() * 9000));
  const refNum = Math.floor(8500 + Math.random() * 1400);

  return {
    id: `bk-${Date.now()}`,
    referenceCode: `#ICZ-${refNum}`,
    clientId: input.clientId,
    clientName: input.clientName,
    barberId: input.barber.id,
    barberName: input.barber.fullName,
    barberAvatarKey: input.barber.avatarKey,
    barberVerified: input.barber.isVerified,
    services: input.services.map((s) => ({
      serviceId: s.id,
      name: s.name,
      priceKobo: s.basePriceKobo,
      durationMinutes: s.durationMinutes,
    })),
    deliveryMode: input.deliveryMode,
    city: input.barber.city,
    neighbourhood: input.barber.neighbourhood,
    salonAddress: input.deliveryMode === 'SALON' ? input.barber.salonAddress : undefined,
    homeStreetAddress: input.deliveryMode === 'HOME' ? input.homeStreetAddress : undefined,
    homeLandmark: input.deliveryMode === 'HOME' ? input.homeLandmark : undefined,
    slotStartIso: input.slotStartIso,
    slotEndIso,
    totalDurationMinutes,
    serviceBaseTotalKobo: pricing.serviceBaseTotalKobo,
    homeServiceFeeKobo: pricing.homeServiceFeeKobo,
    totalPaidKobo: pricing.totalPaidKobo,
    commissionBps,
    platformCommissionKobo: pricing.platformCommissionKobo,
    barberNetKobo: pricing.barberNetKobo,
    status: 'PENDING_ACCEPTANCE',
    checkInPin: pin,
    paymentGateway: input.paymentGateway,
    idempotencyKey: `idem-${Date.now()}`,
    slaExpiresAtIso: new Date(Date.now() + 30 * 60_000).toISOString(),
    createdAtIso: new Date().toISOString(),
  };
}

export function transitionAcceptBooking(booking: BookingRecord): BookingRecord {
  assertBookingTransition(booking.status, 'CONFIRMED');
  return { ...booking, status: 'CONFIRMED', slaExpiresAtIso: undefined };
}

export function transitionDeclineBooking(booking: BookingRecord, reason: string): BookingRecord {
  assertBookingTransition(booking.status, 'DECLINED');
  return { ...booking, status: 'DECLINED', rejectionReason: reason };
}

export function transitionStartServiceWithPin(booking: BookingRecord, enteredPin: string): BookingRecord {
  assertBookingTransition(booking.status, 'IN_PROGRESS');
  if (booking.checkInPin && enteredPin.trim() !== booking.checkInPin) {
    throw new Error('Incorrect 4-digit check-in PIN. Ask the client for their booking PIN.');
  }
  return { ...booking, status: 'IN_PROGRESS' };
}

export function transitionCompleteService(booking: BookingRecord): BookingRecord {
  assertBookingTransition(booking.status, 'COMPLETED');
  return {
    ...booking,
    status: 'COMPLETED',
    completedAtIso: new Date().toISOString(),
  };
}

export function transitionClientCancel(booking: BookingRecord, hoursBeforeSlot: number): {
  updated: BookingRecord;
  refundSummary: string;
} {
  assertBookingTransition(booking.status, 'CANCELLED_BY_CLIENT');
  const settlement = calculateCancellationSettlement({
    scenario: 'CLIENT_CANCEL',
    totalPaidKobo: booking.totalPaidKobo,
    commissionBps: booking.commissionBps,
    hoursBeforeSlot,
  });
  return {
    updated: { ...booking, status: 'CANCELLED_BY_CLIENT' },
    refundSummary: settlement.ruleSummary,
  };
}

export function transitionFlagDispute(booking: BookingRecord, reason: string): BookingRecord {
  assertBookingTransition(booking.status, 'DISPUTED');
  return { ...booking, status: 'DISPUTED', disputeReason: reason };
}

export function getDefaultHomeFeeFallbackKobo(): number {
  return nairaToKobo(1500);
}
