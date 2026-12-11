import type {
  AnalyticsEventName,
  PaymentGateway,
  ServiceDeliveryMode,
} from '@icutz/shared';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

export function isLiveApiConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

async function requestJson<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured; using local preview state.');
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
  };
  const res = await fetch(`${API_BASE_URL}/v1${path}`, {
    ...options,
    headers: { ...headers, ...(options.headers as Record<string, string> | undefined) },
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(errBody || `API request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export const mobileApiClient = {
  signInOrRegister(payload: {
    role: 'CLIENT' | 'BARBER';
    email: string;
    phone: string;
    password: string;
  }) {
    return requestJson<{ requiresOtp: boolean; accessToken?: string }>('/auth/session', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  verifyOtp(payload: { phone: string; code: string }) {
    return requestJson<{ accessToken: string }>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  getCatalogServices() {
    return requestJson<unknown[]>('/barbers/catalog/services');
  },
  getCatalogCities() {
    return requestJson<unknown[]>('/barbers/catalog/cities');
  },
  searchBarbers(params: { city?: string; neighbourhood?: string; minRating?: number }) {
    const qs = new URLSearchParams();
    if (params.city) qs.set('city', params.city);
    if (params.neighbourhood) qs.set('neighbourhood', params.neighbourhood);
    if (params.minRating) qs.set('minRating', String(params.minRating));
    return requestJson<unknown[]>(`/barbers?${qs.toString()}`);
  },
  getBarberSlots(barberId: string, dateIso: string) {
    return requestJson<unknown[]>(
      `/barbers/${encodeURIComponent(barberId)}/slots?date=${encodeURIComponent(dateIso)}`,
    );
  },
  getMyBookings(token: string) {
    return requestJson<unknown[]>('/bookings/my', { token });
  },
  createBookingCheckout(
    token: string,
    payload: {
      barberId: string;
      serviceIds: string[];
      slotStartIso: string;
      deliveryMode: ServiceDeliveryMode;
      homeStreetAddress?: string;
      homeLandmark?: string;
      paymentGateway: PaymentGateway;
      idempotencyKey: string;
    },
  ) {
    return requestJson<{ booking: { id: string; referenceCode: string }; checkout?: { authorizationUrl: string } }>(
      '/bookings/checkout',
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      },
    );
  },
  acceptBooking(token: string, bookingId: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/accept`, {
      method: 'POST',
      token,
    });
  },
  declineBooking(token: string, bookingId: string, reason: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/decline`, {
      method: 'POST',
      token,
      body: JSON.stringify({ reason }),
    });
  },
  startServiceWithPin(token: string, bookingId: string, pin: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/start`, {
      method: 'POST',
      token,
      body: JSON.stringify({ pin }),
    });
  },
  completeService(token: string, bookingId: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/complete`, {
      method: 'POST',
      token,
    });
  },
  cancelBooking(token: string, bookingId: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
      method: 'POST',
      token,
    });
  },
  flagDispute(token: string, bookingId: string, reason: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/dispute`, {
      method: 'POST',
      token,
      body: JSON.stringify({ reason }),
    });
  },
  submitReview(token: string, bookingId: string, rating: number, comment: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/review`, {
      method: 'POST',
      token,
      body: JSON.stringify({ bookingId, rating, comment }),
    });
  },
  updateBarberSchedule(
    token: string,
    payload: {
      isAvailableOnline?: boolean;
      weeklyHours?: Array<{ dayOfWeek: number; isOpen: boolean; startTime: string; endTime: string }>;
    },
  ) {
    return requestJson('/barbers/schedule', {
      method: 'PUT',
      token,
      body: JSON.stringify(payload),
    });
  },
  getKycUploadUrl(token: string, fileName: string) {
    return requestJson<{ objectKey: string; uploadUrl: string }>('/barbers/kyc/upload-url', {
      method: 'POST',
      token,
      body: JSON.stringify({ fileName }),
    });
  },
  logAnalyticsEvent(payload: {
    eventName: AnalyticsEventName;
    city?: string;
    metadata?: Record<string, unknown>;
  }) {
    if (!API_BASE_URL) return Promise.resolve();
    return requestJson('/analytics/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
