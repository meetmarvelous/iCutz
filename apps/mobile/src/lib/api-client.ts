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
  searchBarbers(params: { city?: string; neighbourhood?: string; minRating?: number }) {
    const qs = new URLSearchParams();
    if (params.city) qs.set('city', params.city);
    if (params.neighbourhood) qs.set('neighbourhood', params.neighbourhood);
    if (params.minRating) qs.set('minRating', String(params.minRating));
    return requestJson<unknown[]>(`/barbers?${qs.toString()}`);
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
    return requestJson<{ booking: { id: string; referenceCode: string } }>('/bookings/checkout', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },
  startServiceWithPin(token: string, bookingId: string, pin: string) {
    return requestJson(`/bookings/${encodeURIComponent(bookingId)}/start`, {
      method: 'POST',
      token,
      body: JSON.stringify({ pin }),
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
