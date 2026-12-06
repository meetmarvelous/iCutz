import type { ServiceDeliveryMode } from './types';

export interface BookingPricingInput {
  servicePricesKobo: number[];
  deliveryMode: ServiceDeliveryMode;
  homeServiceSurchargeKobo: number;
  commissionBps: number; // e.g., 1500 = 15%
}

export interface BookingPricingBreakdown {
  serviceBaseTotalKobo: number;
  homeServiceFeeKobo: number;
  totalPaidKobo: number;
  platformCommissionKobo: number;
  barberNetKobo: number;
}

export function calculateBookingPricing(input: BookingPricingInput): BookingPricingBreakdown {
  if (input.servicePricesKobo.length === 0) {
    throw new Error('At least one service must be selected.');
  }
  if (input.commissionBps < 0 || input.commissionBps > 10_000) {
    throw new Error('commissionBps must be between 0 and 10000.');
  }

  const serviceBaseTotalKobo = input.servicePricesKobo.reduce((acc, price) => {
    if (price < 0 || !Number.isInteger(price)) {
      throw new Error('Service prices must be non-negative integer kobo amounts.');
    }
    return acc + price;
  }, 0);

  const homeServiceFeeKobo =
    input.deliveryMode === 'HOME' ? Math.max(0, Math.trunc(input.homeServiceSurchargeKobo)) : 0;

  const totalPaidKobo = serviceBaseTotalKobo + homeServiceFeeKobo;
  const platformCommissionKobo = Math.round((totalPaidKobo * input.commissionBps) / 10_000);
  const barberNetKobo = totalPaidKobo - platformCommissionKobo;

  return {
    serviceBaseTotalKobo,
    homeServiceFeeKobo,
    totalPaidKobo,
    platformCommissionKobo,
    barberNetKobo,
  };
}

export type CancellationScenario =
  | 'CLIENT_CANCEL'
  | 'CLIENT_NO_SHOW'
  | 'BARBER_CANCEL'
  | 'BARBER_NO_SHOW';

export interface CancellationEvaluationInput {
  scenario: CancellationScenario;
  totalPaidKobo: number;
  commissionBps: number;
  /** Hours remaining before scheduled slot start (positive = before slot). */
  hoursBeforeSlot?: number;
  /** Minutes elapsed past scheduled slot start. */
  minutesPastStart?: number;
}

export interface CancellationSettlement {
  clientRefundPct: number;
  clientRefundKobo: number;
  barberGrossShareKobo: number;
  platformCommissionKobo: number;
  barberNetPayoutKobo: number;
  issueBarberStrike: boolean;
  escalateAdminReview: boolean;
  ruleSummary: string;
}

export function calculateCancellationSettlement(
  input: CancellationEvaluationInput,
): CancellationSettlement {
  const { scenario, totalPaidKobo, commissionBps } = input;
  const hoursBefore = input.hoursBeforeSlot ?? 0;
  const minsPast = input.minutesPastStart ?? 0;

  if (scenario === 'CLIENT_CANCEL') {
    if (hoursBefore > 4) {
      return {
        clientRefundPct: 100,
        clientRefundKobo: totalPaidKobo,
        barberGrossShareKobo: 0,
        platformCommissionKobo: 0,
        barberNetPayoutKobo: 0,
        issueBarberStrike: false,
        escalateAdminReview: false,
        ruleSummary: 'Cancelled > 4 hours before slot: 100% client refund.',
      };
    }

    const clientRefundKobo = Math.round(totalPaidKobo * 0.8);
    const barberGrossShareKobo = totalPaidKobo - clientRefundKobo;
    const platformCommissionKobo = Math.round((barberGrossShareKobo * commissionBps) / 10_000);
    const barberNetPayoutKobo = barberGrossShareKobo - platformCommissionKobo;

    return {
      clientRefundPct: 80,
      clientRefundKobo,
      barberGrossShareKobo,
      platformCommissionKobo,
      barberNetPayoutKobo,
      issueBarberStrike: false,
      escalateAdminReview: false,
      ruleSummary: 'Cancelled < 4 hours before slot: 80% client refund, 20% late fee retained.',
    };
  }

  if (scenario === 'CLIENT_NO_SHOW') {
    if (minsPast <= 20) {
      throw new Error('Client no-show can only be logged > 20 minutes past slot start.');
    }
    const barberGrossShareKobo = Math.round(totalPaidKobo * 0.8);
    const platformCommissionKobo = Math.round((barberGrossShareKobo * commissionBps) / 10_000);
    const barberNetPayoutKobo = barberGrossShareKobo - platformCommissionKobo;

    return {
      clientRefundPct: 0,
      clientRefundKobo: 0,
      barberGrossShareKobo,
      platformCommissionKobo,
      barberNetPayoutKobo,
      issueBarberStrike: false,
      escalateAdminReview: true,
      ruleSummary: 'Client no-show (> 20 mins past start): 0% refund, 80% (minus commission) to barber.',
    };
  }

  if (scenario === 'BARBER_CANCEL') {
    return {
      clientRefundPct: 100,
      clientRefundKobo: totalPaidKobo,
      barberGrossShareKobo: 0,
      platformCommissionKobo: 0,
      barberNetPayoutKobo: 0,
      issueBarberStrike: true,
      escalateAdminReview: false,
      ruleSummary: 'Barber cancelled after confirmation: 100% refund + barber strike logged.',
    };
  }

  // BARBER_NO_SHOW
  return {
    clientRefundPct: 100,
    clientRefundKobo: totalPaidKobo,
    barberGrossShareKobo: 0,
    platformCommissionKobo: 0,
    barberNetPayoutKobo: 0,
    issueBarberStrike: true,
    escalateAdminReview: true,
    ruleSummary: 'Barber no-show: 100% refund, immediate strike, and Admin review triggered.',
  };
}

export function evaluateBarberStrikePolicy(strikesLast30Days: number): {
  shouldSuspend: boolean;
  suspensionDays: number;
} {
  if (strikesLast30Days >= 3) {
    return { shouldSuspend: true, suspensionDays: 7 };
  }
  return { shouldSuspend: false, suspensionDays: 0 };
}

export function evaluateBarberRatingPolicy(input: {
  rollingRating: number;
  completedJobsCount: number;
}): { shouldSuspend: boolean; reason?: string } {
  if (input.completedJobsCount >= 5 && input.rollingRating < 3.8) {
    return {
      shouldSuspend: true,
      reason: `Rolling rating (${input.rollingRating.toFixed(1)}) fell below 3.8 minimum after ${input.completedJobsCount} completed jobs.`,
    };
  }
  return { shouldSuspend: false };
}

export function sumServiceDurationsMinutes(durationsMinutes: number[]): number {
  return durationsMinutes.reduce((sum, minutes) => sum + Math.max(0, Math.trunc(minutes)), 0);
}
