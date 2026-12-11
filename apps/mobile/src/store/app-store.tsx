import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  AnalyticsEventName,
  BarberKycApplication,
  BarberPublicProfile,
  BlockedDateRange,
  BookingRecord,
  CityConfig,
  PaymentGateway,
  ServiceCatalogItem,
  ServiceDeliveryMode,
  UserRole,
  WeeklyWorkingHour,
} from '@icutz/shared';
import {
  INITIAL_BARBER_KYC,
  INITIAL_BLOCKED_DATES,
  INITIAL_BOOKINGS,
  INITIAL_WEEKLY_HOURS,
  MOCK_BARBERS,
  MOCK_CITIES,
  MOCK_SERVICES,
} from '@/data/mock-data';
import { isLiveApiConfigured, mobileApiClient } from '@/lib/api-client';
import {
  buildPendingAcceptanceBooking,
  transitionAcceptBooking,
  transitionClientCancel,
  transitionCompleteService,
  transitionDeclineBooking,
  transitionFlagDispute,
  transitionStartServiceWithPin,
} from '@/lib/booking-actions';

export interface AuthSession {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isPhoneVerified: boolean;
  isSuspended: boolean;
}

export interface AnalyticsLogEntry {
  event: AnalyticsEventName;
  timestampIso: string;
  metadata?: Record<string, string | number>;
}

interface AppContextValue {
  session: AuthSession | null;
  pendingAuthDraft: {
    role: 'CLIENT' | 'BARBER';
    email: string;
    phone: string;
    fullName: string;
  } | null;
  cities: CityConfig[];
  selectedCityName: string;
  selectedAreaName: string;
  services: ServiceCatalogItem[];
  barbers: BarberPublicProfile[];
  bookings: BookingRecord[];
  barberIsOnline: boolean;
  weeklyHours: WeeklyWorkingHour[];
  blockedDates: BlockedDateRange[];
  kycApplication: BarberKycApplication;
  analyticsLog: AnalyticsLogEntry[];

  beginAuth: (payload: {
    role: 'CLIENT' | 'BARBER';
    email: string;
    phone: string;
    fullName?: string;
  }) => void;
  verifyOtpAndSignIn: (code: string) => void;
  switchDemoRole: (role: 'CLIENT' | 'BARBER_VERIFIED' | 'BARBER_PENDING') => void;
  logout: () => void;
  setLocationFilter: (cityName: string, areaName: string) => void;
  trackEvent: (event: AnalyticsEventName, metadata?: Record<string, string | number>) => void;
  createBooking: (input: {
    barberId: string;
    serviceIds: string[];
    slotStartIso: string;
    deliveryMode: ServiceDeliveryMode;
    homeStreetAddress?: string;
    homeLandmark?: string;
    paymentGateway: PaymentGateway;
  }) => BookingRecord;
  acceptBooking: (bookingId: string) => void;
  declineBooking: (bookingId: string, reason: string) => void;
  startServiceWithPin: (bookingId: string, pin: string) => void;
  completeService: (bookingId: string) => void;
  cancelClientBooking: (bookingId: string, hoursBeforeSlot?: number) => string;
  flagDispute: (bookingId: string, reason: string) => void;
  submitBookingReview: (bookingId: string, rating: number, comment: string) => void;
  toggleBarberOnline: () => void;
  updateWeeklyHours: (next: WeeklyWorkingHour[]) => void;
  addBlockedDate: (date: string, label: string) => void;
  removeBlockedDate: (id: string) => void;
  submitKycApplication: (patch: Partial<BarberKycApplication>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [pendingAuthDraft, setPendingAuthDraft] = useState<AppContextValue['pendingAuthDraft']>(null);
  const [selectedCityName, setSelectedCityName] = useState('Lagos');
  const [selectedAreaName, setSelectedAreaName] = useState('Lekki');
  const [barbers, setBarbers] = useState<BarberPublicProfile[]>(MOCK_BARBERS);
  const [bookings, setBookings] = useState<BookingRecord[]>(INITIAL_BOOKINGS);
  const [barberIsOnline, setBarberIsOnline] = useState(true);
  const [weeklyHours, setWeeklyHours] = useState<WeeklyWorkingHour[]>(INITIAL_WEEKLY_HOURS);
  const [blockedDates, setBlockedDates] = useState<BlockedDateRange[]>(INITIAL_BLOCKED_DATES);
  const [kycApplication, setKycApplication] = useState<BarberKycApplication>(INITIAL_BARBER_KYC);
  const [analyticsLog, setAnalyticsLog] = useState<AnalyticsLogEntry[]>([]);

  const trackEvent = useCallback(
    (event: AnalyticsEventName, metadata?: Record<string, string | number>) => {
      setAnalyticsLog((prev) => [
        { event, timestampIso: new Date().toISOString(), metadata },
        ...prev.slice(0, 99),
      ]);
      if (isLiveApiConfigured()) {
        mobileApiClient
          .logAnalyticsEvent({ eventName: event, city: selectedCityName, metadata })
          .catch(() => {});
      }
    },
    [selectedCityName],
  );

  const beginAuth = useCallback(
    (payload: { role: 'CLIENT' | 'BARBER'; email: string; phone: string; fullName?: string }) => {
      setPendingAuthDraft({
        role: payload.role,
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        fullName:
          payload.fullName?.trim() ||
          (payload.role === 'BARBER' ? 'Tunde Adeyemi' : 'Dapo Oluwaseun'),
      });
    },
    [],
  );

  const verifyOtpAndSignIn = useCallback(
    (code: string) => {
      if (code.length !== 6) {
        throw new Error('Enter the 6-digit verification code.');
      }
      const draft = pendingAuthDraft ?? {
        role: 'CLIENT' as const,
        email: 'dapo@example.com',
        phone: '8034567890',
        fullName: 'Dapo Oluwaseun',
      };

      const role: UserRole =
        draft.role === 'BARBER'
          ? kycApplication.kycStatus === 'APPROVED'
            ? 'BARBER_VERIFIED'
            : 'BARBER_PENDING'
          : 'CLIENT';

      setSession({
        userId: role === 'CLIENT' ? 'client-1' : 'barber-tunde',
        fullName: draft.fullName,
        email: draft.email,
        phone: draft.phone,
        role,
        isPhoneVerified: true,
        isSuspended: false,
      });
    },
    [pendingAuthDraft, kycApplication.kycStatus],
  );

  const switchDemoRole = useCallback((role: 'CLIENT' | 'BARBER_VERIFIED' | 'BARBER_PENDING') => {
    setSession({
      userId: role === 'CLIENT' ? 'client-1' : 'barber-tunde',
      fullName: role === 'CLIENT' ? 'Dapo Oluwaseun' : 'Tunde Adeyemi',
      email: role === 'CLIENT' ? 'dapo@icutz.ng' : 'tunde@icutz.ng',
      phone: '8034567890',
      role,
      isPhoneVerified: true,
      isSuspended: false,
    });
  }, []);

  const logout = useCallback(() => {
    setSession(null);
    setPendingAuthDraft(null);
  }, []);

  const setLocationFilter = useCallback((cityName: string, areaName: string) => {
    setSelectedCityName(cityName);
    setSelectedAreaName(areaName);
  }, []);

  const createBooking = useCallback(
    (input: {
      barberId: string;
      serviceIds: string[];
      slotStartIso: string;
      deliveryMode: ServiceDeliveryMode;
      homeStreetAddress?: string;
      homeLandmark?: string;
      paymentGateway: PaymentGateway;
    }) => {
      const barber = barbers.find((b) => b.id === input.barberId);
      if (!barber) throw new Error('Selected barber not found.');
      const servicesSelected = MOCK_SERVICES.filter((s) => input.serviceIds.includes(s.id));
      if (servicesSelected.length === 0) throw new Error('Select at least one service.');

      const booking = buildPendingAcceptanceBooking({
        clientId: session?.userId ?? 'client-1',
        clientName: session?.fullName ?? 'Dapo Oluwaseun',
        barber,
        services: servicesSelected,
        slotStartIso: input.slotStartIso,
        deliveryMode: input.deliveryMode,
        homeStreetAddress: input.homeStreetAddress,
        homeLandmark: input.homeLandmark,
        paymentGateway: input.paymentGateway,
      });

      setBookings((prev) => [booking, ...prev]);
      trackEvent('payment_initiated', { gateway: input.paymentGateway });
      trackEvent('payment_succeeded', { totalKobo: booking.totalPaidKobo });
      trackEvent('booking_requested', { barberId: barber.id });
      return booking;
    },
    [barbers, session, trackEvent],
  );

  const acceptBooking = useCallback(
    (bookingId: string) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? transitionAcceptBooking(b) : b)),
      );
      trackEvent('barber_accepted', { bookingId });
    },
    [trackEvent],
  );

  const declineBooking = useCallback(
    (bookingId: string, reason: string) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? transitionDeclineBooking(b, reason) : b)),
      );
      trackEvent('booking_failed_or_expired', { bookingId, reason });
    },
    [trackEvent],
  );

  const startServiceWithPin = useCallback((bookingId: string, pin: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? transitionStartServiceWithPin(b, pin) : b)),
    );
  }, []);

  const completeService = useCallback(
    (bookingId: string) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? transitionCompleteService(b) : b)),
      );
      trackEvent('booking_completed', { bookingId });
    },
    [trackEvent],
  );

  const cancelClientBooking = useCallback(
    (bookingId: string, hoursBeforeSlot = 6) => {
      let summary = '';
      setBookings((prev) =>
        prev.map((b) => {
          if (b.id !== bookingId) return b;
          const res = transitionClientCancel(b, hoursBeforeSlot);
          summary = res.refundSummary;
          return res.updated;
        }),
      );
      return summary;
    },
    [],
  );

  const flagDispute = useCallback((bookingId: string, reason: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? transitionFlagDispute(b, reason) : b)),
    );
  }, []);

  const submitBookingReview = useCallback(
    (bookingId: string, rating: number, comment: string) => {
      const target = bookings.find((b) => b.id === bookingId);
      if (!target) return;

      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, hasReview: true } : b)),
      );

      setBarbers((prev) =>
        prev.map((barber) => {
          if (barber.id !== target.barberId) return barber;
          const firstName = (session?.fullName ?? 'Dapo').split(' ')[0];
          const nextReviews = [
            {
              id: `rev-${Date.now()}`,
              bookingId,
              reviewerFirstName: firstName,
              rating,
              comment,
              createdAt: 'Just now',
            },
            ...barber.reviews,
          ];
          const nextCount = barber.reviewCount + 1;
          const nextAvg = Number(
            ((barber.rating * barber.reviewCount + rating) / nextCount).toFixed(1),
          );
          return {
            ...barber,
            rating: nextAvg,
            reviewCount: nextCount,
            reviews: nextReviews,
          };
        }),
      );
      trackEvent('review_submitted', { bookingId, rating });
    },
    [bookings, session, trackEvent],
  );

  const toggleBarberOnline = useCallback(() => {
    setBarberIsOnline((prev) => !prev);
  }, []);

  const updateWeeklyHours = useCallback((next: WeeklyWorkingHour[]) => {
    setWeeklyHours(next);
  }, []);

  const addBlockedDate = useCallback((date: string, label: string) => {
    setBlockedDates((prev) => [...prev, { id: `blk-${Date.now()}`, date, label }]);
  }, []);

  const removeBlockedDate = useCallback((id: string) => {
    setBlockedDates((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const submitKycApplication = useCallback((patch: Partial<BarberKycApplication>) => {
    setKycApplication((prev) => ({
      ...prev,
      ...patch,
      kycStatus: 'PENDING_APPROVAL',
      rejectionReason: undefined,
      submittedAtIso: new Date().toISOString(),
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      session,
      pendingAuthDraft,
      cities: MOCK_CITIES,
      selectedCityName,
      selectedAreaName,
      services: MOCK_SERVICES,
      barbers,
      bookings,
      barberIsOnline,
      weeklyHours,
      blockedDates,
      kycApplication,
      analyticsLog,
      beginAuth,
      verifyOtpAndSignIn,
      switchDemoRole,
      logout,
      setLocationFilter,
      trackEvent,
      createBooking,
      acceptBooking,
      declineBooking,
      startServiceWithPin,
      completeService,
      cancelClientBooking,
      flagDispute,
      submitBookingReview,
      toggleBarberOnline,
      updateWeeklyHours,
      addBlockedDate,
      removeBlockedDate,
      submitKycApplication,
    }),
    [
      session,
      pendingAuthDraft,
      selectedCityName,
      selectedAreaName,
      barbers,
      bookings,
      barberIsOnline,
      weeklyHours,
      blockedDates,
      kycApplication,
      analyticsLog,
      beginAuth,
      verifyOtpAndSignIn,
      switchDemoRole,
      logout,
      setLocationFilter,
      trackEvent,
      createBooking,
      acceptBooking,
      declineBooking,
      startServiceWithPin,
      completeService,
      cancelClientBooking,
      flagDispute,
      submitBookingReview,
      toggleBarberOnline,
      updateWeeklyHours,
      addBlockedDate,
      removeBlockedDate,
      submitKycApplication,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppProvider.');
  }
  return ctx;
}
