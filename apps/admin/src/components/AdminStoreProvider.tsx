'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  nairaToKobo,
  type AccountStatus,
  type BarberKycApplication,
  type BookingRecord,
  type CityConfig,
  type PayoutLedgerEntry,
  type ServiceCatalogItem,
  type UserRole,
} from '@icutz/shared';
import { adminApiClient } from '@/lib/api-client';

export interface AdminManagedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  city: string;
  status: AccountStatus;
  completedJobs: number;
  rollingRating?: number;
  strikes30d: number;
  commissionOverrideBps?: number;
}

export interface AdminBookingRow extends BookingRecord {
  disputeNote?: string;
}

const INITIAL_SERVICES: ServiceCatalogItem[] = [
  { id: 'svc-haircut', name: 'Haircut', category: 'Hair', description: 'Precision clipper and scissor cut', basePriceKobo: nairaToKobo(5000), durationMinutes: 30, isActive: true },
  { id: 'svc-beard', name: 'Beard Trim', category: 'Beard', description: 'Hot-towel trim & line-up', basePriceKobo: nairaToKobo(2500), durationMinutes: 20, isActive: true },
  { id: 'svc-full', name: 'Full Grooming', category: 'Package', description: 'Haircut + Beard Sculpting', basePriceKobo: nairaToKobo(7000), durationMinutes: 45, isActive: true },
  { id: 'svc-lineup', name: 'Line Up', category: 'Detail', description: 'Crisp hairline & neck taper', basePriceKobo: nairaToKobo(3000), durationMinutes: 15, isActive: true },
];

const INITIAL_CITIES: CityConfig[] = [
  { id: 'city-lagos', name: 'Lagos', areas: ['Lekki Phase 1', 'Victoria Island', 'Ikoyi', 'Yaba', 'Ikeja GRA'], isActive: true, defaultHomeSurchargeKobo: nairaToKobo(1500) },
  { id: 'city-abuja', name: 'Abuja', areas: ['Wuse II', 'Maitama', 'Gwarinpa'], isActive: true, defaultHomeSurchargeKobo: nairaToKobo(2000) },
  { id: 'city-ph', name: 'Port Harcourt', areas: ['GRA Phase 2', 'Peter Odili Rd'], isActive: false, defaultHomeSurchargeKobo: nairaToKobo(1500) },
];

const INITIAL_KYC_QUEUE: BarberKycApplication[] = [
  {
    id: 'kyc-101',
    barberId: 'barber-emeka',
    fullName: 'Emeka Nwankwo',
    email: 'emeka@cutz.ng',
    phone: '+2348091122334',
    city: 'Lagos',
    neighbourhood: 'Yaba',
    bio: '6 years experience specializing in low skin fades, razor tapers, and dread maintenance.',
    salonAddress: '45 Herbert Macaulay Way, Yaba, Lagos',
    serviceRadiusKm: 10,
    homeServiceSurchargeKobo: nairaToKobo(1500),
    selectedServiceIds: ['svc-haircut', 'svc-beard', 'svc-lineup'],
    governmentIdType: 'NIN',
    governmentIdSignedUrl: '/images/barber_chidi.jpg',
    bankCode: '058',
    bankName: 'GTBank',
    accountNumber: '0234891204',
    accountNameVerified: 'Emeka Nwankwo',
    kycStatus: 'PENDING_APPROVAL',
    submittedAtIso: '2026-12-05T14:20:00.000Z',
  },
  {
    id: 'kyc-102',
    barberId: 'barber-sadiq',
    fullName: 'Sadiq Bello',
    email: 'sadiq@grooming.ng',
    phone: '+2348059988776',
    city: 'Abuja',
    neighbourhood: 'Wuse II',
    bio: 'Executive grooming specialist for home appointments and private studio cuts in Abuja.',
    salonAddress: '18 Aminu Kano Crescent, Wuse II, Abuja',
    serviceRadiusKm: 15,
    homeServiceSurchargeKobo: nairaToKobo(2000),
    selectedServiceIds: ['svc-haircut', 'svc-full'],
    governmentIdType: 'DRIVERS_LICENSE',
    governmentIdSignedUrl: '/images/barber_segun.jpg',
    bankCode: '044',
    bankName: 'Access Bank',
    accountNumber: '0987654321',
    accountNameVerified: 'Sadiq Bello',
    kycStatus: 'PENDING_APPROVAL',
    submittedAtIso: '2026-12-06T06:10:00.000Z',
  },
];

const INITIAL_BOOKINGS: AdminBookingRow[] = [
  {
    id: 'ICZ-8492',
    referenceCode: '#ICZ-8492',
    clientId: 'client-1',
    clientName: 'Dapo Oluwaseun',
    barberId: 'barber-tunde',
    barberName: 'Tunde Adeyemi',
    barberAvatarKey: 'tunde',
    barberVerified: true,
    services: [{ serviceId: 'svc-full', name: 'Full Grooming', priceKobo: nairaToKobo(7000), durationMinutes: 45 }],
    deliveryMode: 'HOME',
    city: 'Lagos',
    neighbourhood: 'Lekki Phase 1',
    homeStreetAddress: '14 Admiralty Way, Lekki Phase 1',
    slotStartIso: '2026-12-06T14:30:00.000Z',
    slotEndIso: '2026-12-06T15:15:00.000Z',
    totalDurationMinutes: 45,
    serviceBaseTotalKobo: nairaToKobo(7000),
    homeServiceFeeKobo: nairaToKobo(1500),
    totalPaidKobo: nairaToKobo(8500),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(1275),
    barberNetKobo: nairaToKobo(7225),
    status: 'CONFIRMED',
    idempotencyKey: 'idem-8492',
    createdAtIso: '2026-12-06T07:00:00.000Z',
  },
  {
    id: 'ICZ-8491',
    referenceCode: '#ICZ-8491',
    clientId: 'client-2',
    clientName: 'Amaka Nwosu',
    barberId: 'barber-chidi',
    barberName: 'Chidi Okafor',
    barberAvatarKey: 'chidi',
    barberVerified: true,
    services: [{ serviceId: 'svc-haircut', name: 'Haircut', priceKobo: nairaToKobo(5000), durationMinutes: 30 }],
    deliveryMode: 'HOME',
    city: 'Lagos',
    neighbourhood: 'Victoria Island',
    slotStartIso: '2026-12-06T16:00:00.000Z',
    slotEndIso: '2026-12-06T16:30:00.000Z',
    totalDurationMinutes: 30,
    serviceBaseTotalKobo: nairaToKobo(5000),
    homeServiceFeeKobo: nairaToKobo(1500),
    totalPaidKobo: nairaToKobo(6500),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(975),
    barberNetKobo: nairaToKobo(5525),
    status: 'PENDING_ACCEPTANCE',
    idempotencyKey: 'idem-8491',
    createdAtIso: '2026-12-06T07:35:00.000Z',
  },
  {
    id: 'ICZ-8488',
    referenceCode: '#ICZ-8488',
    clientId: 'client-3',
    clientName: 'Ibrahim Musa',
    barberId: 'barber-segun',
    barberName: 'Segun Balogun',
    barberAvatarKey: 'segun',
    barberVerified: true,
    services: [{ serviceId: 'svc-full', name: 'Full Grooming', priceKobo: nairaToKobo(7000), durationMinutes: 45 }],
    deliveryMode: 'SALON',
    city: 'Lagos',
    neighbourhood: 'Ikoyi',
    slotStartIso: '2026-12-05T13:00:00.000Z',
    slotEndIso: '2026-12-05T13:45:00.000Z',
    totalDurationMinutes: 45,
    serviceBaseTotalKobo: nairaToKobo(7000),
    homeServiceFeeKobo: 0,
    totalPaidKobo: nairaToKobo(7000),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(1050),
    barberNetKobo: nairaToKobo(5950),
    status: 'DISPUTED',
    disputeReason: 'Barber arrived 40 minutes late and cut was rushed.',
    idempotencyKey: 'idem-8488',
    createdAtIso: '2026-12-05T10:00:00.000Z',
  },
  {
    id: 'ICZ-8485',
    referenceCode: '#ICZ-8485',
    clientId: 'client-4',
    clientName: 'Tobi Bakare',
    barberId: 'barber-kemi',
    barberName: 'Kemi Adesina',
    barberAvatarKey: 'kemi',
    barberVerified: true,
    services: [{ serviceId: 'svc-haircut', name: 'Haircut', priceKobo: nairaToKobo(5000), durationMinutes: 30 }],
    deliveryMode: 'SALON',
    city: 'Lagos',
    neighbourhood: 'Lekki Phase 1',
    slotStartIso: '2026-12-05T11:00:00.000Z',
    slotEndIso: '2026-12-05T11:30:00.000Z',
    totalDurationMinutes: 30,
    serviceBaseTotalKobo: nairaToKobo(5000),
    homeServiceFeeKobo: 0,
    totalPaidKobo: nairaToKobo(5000),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(750),
    barberNetKobo: nairaToKobo(4250),
    status: 'COMPLETED',
    idempotencyKey: 'idem-8485',
    createdAtIso: '2026-12-04T15:00:00.000Z',
  },
  {
    id: 'ICZ-8482',
    referenceCode: '#ICZ-8482',
    clientId: 'client-5',
    clientName: 'Femi Coker',
    barberId: 'barber-tunde',
    barberName: 'Tunde Adeyemi',
    barberAvatarKey: 'tunde',
    barberVerified: true,
    services: [{ serviceId: 'svc-full', name: 'Full Grooming', priceKobo: nairaToKobo(7000), durationMinutes: 45 }],
    deliveryMode: 'HOME',
    city: 'Lagos',
    neighbourhood: 'Lekki Phase 1',
    slotStartIso: '2026-12-04T16:00:00.000Z',
    slotEndIso: '2026-12-04T16:45:00.000Z',
    totalDurationMinutes: 45,
    serviceBaseTotalKobo: nairaToKobo(7000),
    homeServiceFeeKobo: nairaToKobo(1500),
    totalPaidKobo: nairaToKobo(8500),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(1275),
    barberNetKobo: nairaToKobo(7225),
    status: 'COMPLETED',
    idempotencyKey: 'idem-8482',
    createdAtIso: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'ICZ-8479',
    referenceCode: '#ICZ-8479',
    clientId: 'client-6',
    clientName: 'Yemi Lawal',
    barberId: 'barber-kemi',
    barberName: 'Kemi Adesina',
    barberAvatarKey: 'kemi',
    barberVerified: true,
    services: [{ serviceId: 'svc-beard', name: 'Beard Trim', priceKobo: nairaToKobo(2500), durationMinutes: 20 }],
    deliveryMode: 'SALON',
    city: 'Lagos',
    neighbourhood: 'Lekki Phase 1',
    slotStartIso: '2026-12-06T12:00:00.000Z',
    slotEndIso: '2026-12-06T12:20:00.000Z',
    totalDurationMinutes: 20,
    serviceBaseTotalKobo: nairaToKobo(2500),
    homeServiceFeeKobo: 0,
    totalPaidKobo: nairaToKobo(2500),
    commissionBps: 1500,
    platformCommissionKobo: nairaToKobo(375),
    barberNetKobo: nairaToKobo(2125),
    status: 'CONFIRMED',
    idempotencyKey: 'idem-8479',
    createdAtIso: '2026-12-05T19:20:00.000Z',
  },
];

const INITIAL_PAYOUTS: PayoutLedgerEntry[] = [
  {
    id: 'pay-tunde',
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
  {
    id: 'pay-kemi',
    barberId: 'barber-kemi',
    barberName: 'Kemi Adesina',
    bankName: 'Zenith Bank',
    accountNumber: '2004567812',
    clearedJobsCount: 9,
    pendingJobsCount: 0,
    clearedNetKobo: nairaToKobo(58650),
    pendingClearanceKobo: 0,
    status: 'CLEARED',
  },
  {
    id: 'pay-chidi',
    barberId: 'barber-chidi',
    barberName: 'Chidi Okafor',
    bankName: 'Access Bank',
    accountNumber: '0712349876',
    clearedJobsCount: 4,
    pendingJobsCount: 0,
    clearedNetKobo: nairaToKobo(23800),
    pendingClearanceKobo: 0,
    status: 'PAID',
    lastSettledAtIso: '2026-12-05T18:00:00.000Z',
  },
];

const INITIAL_USERS: AdminManagedUser[] = [
  { id: 'barber-tunde', fullName: 'Tunde Adeyemi', email: 'tunde@icutz.ng', phone: '+2348034567890', role: 'BARBER_VERIFIED', city: 'Lagos', status: 'ACTIVE', completedJobs: 142, rollingRating: 4.9, strikes30d: 0 },
  { id: 'barber-kemi', fullName: 'Kemi Adesina', email: 'kemi@icutz.ng', phone: '+2348021112233', role: 'BARBER_VERIFIED', city: 'Lagos', status: 'ACTIVE', completedJobs: 230, rollingRating: 4.9, strikes30d: 0, commissionOverrideBps: 1200 },
  { id: 'barber-segun', fullName: 'Segun Balogun', email: 'segun@icutz.ng', phone: '+2348055556677', role: 'BARBER_VERIFIED', city: 'Lagos', status: 'ACTIVE', completedJobs: 71, rollingRating: 4.7, strikes30d: 2 },
  { id: 'barber-emeka', fullName: 'Emeka Nwankwo', email: 'emeka@cutz.ng', phone: '+2348091122334', role: 'BARBER_PENDING', city: 'Lagos', status: 'ACTIVE', completedJobs: 0, strikes30d: 0 },
  { id: 'client-1', fullName: 'Dapo Oluwaseun', email: 'dapo@icutz.ng', phone: '+2348031110001', role: 'CLIENT', city: 'Lagos', status: 'ACTIVE', completedJobs: 5, strikes30d: 0 },
  { id: 'client-3', fullName: 'Ibrahim Musa', email: 'ibrahim@example.com', phone: '+2348063334455', role: 'CLIENT', city: 'Lagos', status: 'ACTIVE', completedJobs: 2, strikes30d: 0 },
];

interface AdminContextValue {
  isLiveApiMode: boolean;
  adminToken: string;
  setAdminToken: (token: string) => void;
  signInAdmin: (payload: { email: string; phone: string; password: string }) => Promise<void>;
  signOutAdmin: () => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  globalCommissionPct: number;
  setGlobalCommissionPct: (pct: number) => void;
  kycQueue: BarberKycApplication[];
  bookings: AdminBookingRow[];
  services: ServiceCatalogItem[];
  payouts: PayoutLedgerEntry[];
  cities: CityConfig[];
  users: AdminManagedUser[];
  approveKyc: (kycId: string) => void;
  rejectKyc: (kycId: string, reason: string) => void;
  resolveDispute: (bookingId: string, decision: 'RESOLVED_REFUND' | 'RESOLVED_PAYOUT', note: string) => void;
  adminCancelBooking: (bookingId: string) => void;
  upsertService: (item: ServiceCatalogItem) => void;
  markPayoutPaid: (payoutId: string) => void;
  toggleCityActive: (cityId: string) => void;
  addCity: (name: string, areasCsv: string, defaultHomeFeeNgn: number) => void;
  toggleUserSuspend: (userId: string) => void;
  setBarberCommissionOverride: (userId: string, bps?: number) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [adminToken, setAdminTokenState] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');
  const isLiveApiMode = adminApiClient.isConfigured();

  const setAdminToken = useCallback((token: string) => {
    setAdminTokenState(token);
    if (typeof window !== 'undefined') {
      if (token) window.sessionStorage.setItem('icutz_admin_jwt', token);
      else window.sessionStorage.removeItem('icutz_admin_jwt');
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.sessionStorage.getItem('icutz_admin_jwt');
    if (saved) setAdminTokenState(saved);
  }, []);

  const signInAdmin = useCallback(
    async (payload: { email: string; phone: string; password: string }) => {
      const res = await adminApiClient.signIn(payload);
      if (!res.accessToken) {
        throw new Error('Admin account requires verified phone or valid credentials.');
      }
      setAdminToken(res.accessToken);
    },
    [setAdminToken],
  );

  const signOutAdmin = useCallback(() => {
    setAdminToken('');
  }, [setAdminToken]);
  const [globalCommissionPct, setGlobalCommissionPctState] = useState(15);
  const [kycQueue, setKycQueue] = useState<BarberKycApplication[]>(INITIAL_KYC_QUEUE);
  const [bookings, setBookings] = useState<AdminBookingRow[]>(INITIAL_BOOKINGS);
  const [services, setServices] = useState<ServiceCatalogItem[]>(INITIAL_SERVICES);
  const [payouts, setPayouts] = useState<PayoutLedgerEntry[]>(INITIAL_PAYOUTS);
  const [cities, setCities] = useState<CityConfig[]>(INITIAL_CITIES);
  const [users, setUsers] = useState<AdminManagedUser[]>(INITIAL_USERS);

  const setGlobalCommissionPct = useCallback(
    (pct: number) => {
      setGlobalCommissionPctState(pct);
      if (isLiveApiMode && adminToken) {
        adminApiClient.updateGlobalCommission(adminToken, Math.round(pct * 100)).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  // Hydrate all admin data from live API when configured and authenticated
  useEffect(() => {
    if (!isLiveApiMode || !adminToken) return;
    let active = true;

    Promise.allSettled([
      adminApiClient.fetchServices(adminToken),
      adminApiClient.fetchCities(adminToken),
      adminApiClient.fetchPayouts(adminToken),
    ]).then(([svcRes, cityRes, payoutRes]) => {
      if (!active) return;
      if (svcRes.status === 'fulfilled' && Array.isArray(svcRes.value) && svcRes.value.length > 0) {
        setServices(svcRes.value as ServiceCatalogItem[]);
      }
      if (cityRes.status === 'fulfilled' && Array.isArray(cityRes.value) && cityRes.value.length > 0) {
        setCities(cityRes.value as CityConfig[]);
      }
      if (payoutRes.status === 'fulfilled' && Array.isArray(payoutRes.value) && payoutRes.value.length > 0) {
        setPayouts(payoutRes.value as PayoutLedgerEntry[]);
      }
    });

    return () => {
      active = false;
    };
  }, [isLiveApiMode, adminToken]);

  const approveKyc = useCallback(
    (kycId: string) => {
      const target = kycQueue.find((k) => k.id === kycId);
      setKycQueue((prev) =>
        prev.map((item) =>
          item.id === kycId ? { ...item, kycStatus: 'APPROVED', rejectionReason: undefined } : item,
        ),
      );
      if (isLiveApiMode && adminToken && target) {
        adminApiClient.approveKyc(adminToken, target.barberId).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken, kycQueue],
  );

  const rejectKyc = useCallback(
    (kycId: string, reason: string) => {
      const target = kycQueue.find((k) => k.id === kycId);
      setKycQueue((prev) =>
        prev.map((item) =>
          item.id === kycId ? { ...item, kycStatus: 'REJECTED', rejectionReason: reason } : item,
        ),
      );
      if (isLiveApiMode && adminToken && target) {
        adminApiClient.rejectKyc(adminToken, target.barberId, reason).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken, kycQueue],
  );

  const resolveDispute = useCallback(
    (bookingId: string, decision: 'RESOLVED_REFUND' | 'RESOLVED_PAYOUT', note: string) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: decision, disputeNote: note } : b)),
      );
      if (isLiveApiMode && adminToken) {
        adminApiClient
          .resolveDispute(adminToken, bookingId, {
            decision,
            refundPercentage: decision === 'RESOLVED_REFUND' ? 100 : 0,
            adminNote: note,
          })
          .catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  const adminCancelBooking = useCallback((bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'RESOLVED_REFUND', disputeNote: 'Admin cancelled & refunded 100%.' } : b)),
    );
  }, []);

  const upsertService = useCallback(
    (item: ServiceCatalogItem) => {
      setServices((prev) => {
        const exists = prev.some((s) => s.id === item.id);
        if (exists) return prev.map((s) => (s.id === item.id ? item : s));
        return [...prev, item];
      });
      if (isLiveApiMode && adminToken) {
        adminApiClient
          .upsertService(adminToken, {
            name: item.name,
            category: item.category,
            description: item.description,
            basePriceKobo: item.basePriceKobo,
            durationMinutes: item.durationMinutes,
            isActive: item.isActive,
          })
          .catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  const markPayoutPaid = useCallback(
    (payoutId: string) => {
      const entry = payouts.find((p) => p.id === payoutId);
      setPayouts((prev) =>
        prev.map((p) =>
          p.id === payoutId
            ? { ...p, status: 'PAID', lastSettledAtIso: new Date().toISOString() }
            : p,
        ),
      );
      if (isLiveApiMode && adminToken && entry) {
        adminApiClient.settlePayoutBatch(adminToken, entry.barberId, 'admin').catch(() => {});
      }
    },
    [isLiveApiMode, adminToken, payouts],
  );

  const toggleCityActive = useCallback(
    (cityId: string) => {
      setCities((prev) =>
        prev.map((c) => (c.id === cityId ? { ...c, isActive: !c.isActive } : c)),
      );
      if (isLiveApiMode && adminToken) {
        adminApiClient.toggleCity(adminToken, cityId).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  const addCity = useCallback(
    (name: string, areasCsv: string, defaultHomeFeeNgn: number) => {
      const areas = areasCsv
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
      setCities((prev) => [
        ...prev,
        {
          id: `city-${Date.now()}`,
          name: name.trim(),
          areas,
          isActive: true,
          defaultHomeSurchargeKobo: nairaToKobo(defaultHomeFeeNgn),
        },
      ]);
      if (isLiveApiMode && adminToken) {
        adminApiClient.createCity(adminToken, { name: name.trim(), areas, defaultHomeFeeNgn }).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  const toggleUserSuspend = useCallback(
    (userId: string) => {
      const target = users.find((u) => u.id === userId);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === userId
            ? { ...u, status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }
            : u,
        ),
      );
      if (isLiveApiMode && adminToken && target) {
        const call =
          target.status === 'ACTIVE'
            ? adminApiClient.suspendUser(adminToken, userId)
            : adminApiClient.unsuspendUser(adminToken, userId);
        call.catch(() => {});
      }
    },
    [isLiveApiMode, adminToken, users],
  );

  const setBarberCommissionOverride = useCallback(
    (userId: string, bps?: number) => {
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, commissionOverrideBps: bps } : u)),
      );
      if (isLiveApiMode && adminToken) {
        adminApiClient.setBarberCommission(adminToken, userId, bps ?? null).catch(() => {});
      }
    },
    [isLiveApiMode, adminToken],
  );

  const value = useMemo(
    () => ({
      isLiveApiMode,
      adminToken,
      setAdminToken,
      signInAdmin,
      signOutAdmin,
      globalSearch,
      setGlobalSearch,
      globalCommissionPct,
      setGlobalCommissionPct,
      kycQueue,
      bookings,
      services,
      payouts,
      cities,
      users,
      approveKyc,
      rejectKyc,
      resolveDispute,
      adminCancelBooking,
      upsertService,
      markPayoutPaid,
      toggleCityActive,
      addCity,
      toggleUserSuspend,
      setBarberCommissionOverride,
    }),
    [
      isLiveApiMode,
      adminToken,
      setAdminToken,
      signInAdmin,
      signOutAdmin,
      globalSearch,
      globalCommissionPct,
      kycQueue,
      bookings,
      services,
      payouts,
      cities,
      users,
      approveKyc,
      rejectKyc,
      resolveDispute,
      adminCancelBooking,
      upsertService,
      markPayoutPaid,
      toggleCityActive,
      addCity,
      toggleUserSuspend,
      setBarberCommissionOverride,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdminStore(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdminStore must be used inside AdminStoreProvider');
  return ctx;
}
