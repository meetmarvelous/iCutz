export type UserRole = 'CLIENT' | 'BARBER_PENDING' | 'BARBER_VERIFIED' | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export type KycStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export type BookingStatus =
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED'
  | 'EXPIRED'
  | 'PENDING_ACCEPTANCE'
  | 'CONFIRMED'
  | 'DECLINED'
  | 'AUTO_EXPIRED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'DISPUTED'
  | 'CANCELLED_BY_CLIENT'
  | 'CANCELLED_BY_BARBER'
  | 'NO_SHOW'
  | 'RESOLVED_REFUND'
  | 'RESOLVED_PAYOUT';

export type ServiceDeliveryMode = 'SALON' | 'HOME';

export type PaymentGateway = 'PAYSTACK' | 'FLUTTERWAVE';

export type PaymentChannel = 'CARD' | 'BANK_TRANSFER';

export type AnalyticsEventName =
  | 'service_selected'
  | 'booking_initiated'
  | 'payment_initiated'
  | 'payment_succeeded'
  | 'booking_requested'
  | 'barber_accepted'
  | 'booking_completed'
  | 'booking_failed_or_expired'
  | 'review_submitted';

export interface CityConfig {
  id: string;
  name: string;
  areas: string[];
  isActive: boolean;
  defaultHomeSurchargeKobo: number;
}

export interface ServiceCatalogItem {
  id: string;
  name: string;
  category: string;
  description: string;
  basePriceKobo: number;
  durationMinutes: number;
  isActive: boolean;
}

export interface ReviewItem {
  id: string;
  bookingId: string;
  reviewerFirstName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface WeeklyWorkingHour {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  dayLabel: string;
  isOpen: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
}

export interface BlockedDateRange {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  startTime?: string; // optional partial block; omitted = full day
  endTime?: string;
}

export interface BarberPublicProfile {
  id: string;
  userId: string;
  fullName: string;
  avatarKey: 'tunde' | 'chidi' | 'kemi' | 'segun' | string;
  avatarUrl?: string;
  bio: string;
  city: string;
  neighbourhood: string;
  salonAddress: string;
  serviceRadiusKm: number;
  homeServiceSurchargeKobo: number;
  isVerified: boolean;
  isAvailableOnline: boolean;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  serviceIds: string[];
  nextAvailableSlotLabel: string;
  availableSlots: Array<{
    id: string;
    dateIso: string;
    startIso: string;
    endIso: string;
    displayTime: string;
    isBooked: boolean;
  }>;
  reviews: ReviewItem[];
}

export interface BookingRecord {
  id: string;
  referenceCode: string;
  clientId: string;
  clientName: string;
  barberId: string;
  barberName: string;
  barberAvatarKey: string;
  barberVerified: boolean;
  services: Array<{
    serviceId: string;
    name: string;
    priceKobo: number;
    durationMinutes: number;
  }>;
  deliveryMode: ServiceDeliveryMode;
  city: string;
  neighbourhood: string;
  salonAddress?: string;
  /** Masked on barber view until status is CONFIRMED or later. */
  homeStreetAddress?: string;
  homeLandmark?: string;
  slotStartIso: string;
  slotEndIso: string;
  totalDurationMinutes: number;
  serviceBaseTotalKobo: number;
  homeServiceFeeKobo: number;
  totalPaidKobo: number;
  commissionBps: number;
  platformCommissionKobo: number;
  barberNetKobo: number;
  status: BookingStatus;
  checkInPin?: string;
  paymentGateway?: PaymentGateway;
  idempotencyKey: string;
  slaExpiresAtIso?: string;
  slotLockExpiresAtIso?: string;
  completedAtIso?: string;
  disputeReason?: string;
  rejectionReason?: string;
  hasReview?: boolean;
  createdAtIso: string;
}

export interface BarberKycApplication {
  id: string;
  barberId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  neighbourhood: string;
  bio: string;
  salonAddress: string;
  serviceRadiusKm: number;
  homeServiceSurchargeKobo: number;
  selectedServiceIds: string[];
  governmentIdType: 'NIN' | 'DRIVERS_LICENSE' | 'PASSPORT';
  governmentIdSignedUrl?: string;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountNameVerified: string;
  kycStatus: KycStatus;
  rejectionReason?: string;
  submittedAtIso: string;
}

export interface PayoutLedgerEntry {
  id: string;
  barberId: string;
  barberName: string;
  bankName: string;
  accountNumber: string;
  clearedJobsCount: number;
  pendingJobsCount: number;
  clearedNetKobo: number;
  pendingClearanceKobo: number;
  status: 'PENDING_CLEARANCE' | 'CLEARED' | 'PAID';
  lastSettledAtIso?: string;
}
