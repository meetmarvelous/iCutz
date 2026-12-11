const ADMIN_API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

async function adminFetch<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  if (!ADMIN_API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured; running in local preview mode.');
  }
  const res = await fetch(`${ADMIN_API_URL}/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) {
    throw new Error(await res.text());
  }
  return (await res.json()) as T;
}

export const adminApiClient = {
  isConfigured: () => ADMIN_API_URL.length > 0,
  signIn: (payload: { email: string; phone: string; password: string }) =>
    adminFetch<{ accessToken?: string; requiresOtp?: boolean }>('/auth/session', '', {
      method: 'POST',
      body: JSON.stringify({ role: 'CLIENT', ...payload }),
    }),
  fetchOverview: (token: string) => adminFetch<Record<string, number>>('/admin/overview', token),
  fetchBookings: (token: string, status?: string, city?: string) => {
    const qs = new URLSearchParams();
    if (status && status !== 'ALL') qs.set('status', status);
    if (city && city !== 'ALL') qs.set('city', city);
    return adminFetch<unknown[]>(`/admin/bookings?${qs.toString()}`, token);
  },
  fetchServices: (token: string) => adminFetch<unknown[]>('/admin/services', token),
  upsertService: (token: string, payload: Record<string, unknown>) =>
    adminFetch('/admin/services', token, { method: 'POST', body: JSON.stringify(payload) }),
  updateGlobalCommission: (token: string, globalCommissionBps: number) =>
    adminFetch('/admin/settings/commission', token, {
      method: 'PATCH',
      body: JSON.stringify({ globalCommissionBps }),
    }),
  fetchCities: (token: string) => adminFetch<unknown[]>('/admin/cities', token),
  createCity: (token: string, payload: { name: string; areas: string[]; defaultHomeFeeNgn: number }) =>
    adminFetch('/admin/cities', token, { method: 'POST', body: JSON.stringify(payload) }),
  toggleCity: (token: string, cityId: string) =>
    adminFetch(`/admin/cities/${encodeURIComponent(cityId)}/toggle`, token, { method: 'PATCH' }),
  fetchUsers: (token: string) => adminFetch<unknown[]>('/admin/users', token),
  fetchPayouts: (token: string) => adminFetch<unknown[]>('/admin/payouts', token),
  fetchKycQueue: (token: string) => adminFetch<unknown[]>('/admin/kyc/queue', token),
  approveKyc: (token: string, barberId: string) =>
    adminFetch(`/admin/kyc/${encodeURIComponent(barberId)}/approve`, token, { method: 'POST' }),
  rejectKyc: (token: string, barberId: string, reason: string) =>
    adminFetch(`/admin/kyc/${encodeURIComponent(barberId)}/reject`, token, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  suspendUser: (token: string, userId: string) =>
    adminFetch(`/admin/users/${encodeURIComponent(userId)}/suspend`, token, { method: 'POST' }),
  unsuspendUser: (token: string, userId: string) =>
    adminFetch(`/admin/users/${encodeURIComponent(userId)}/unsuspend`, token, { method: 'POST' }),
  setBarberCommission: (token: string, barberProfileId: string, commissionOverrideBps: number | null) =>
    adminFetch(`/admin/users/${encodeURIComponent(barberProfileId)}/commission`, token, {
      method: 'PATCH',
      body: JSON.stringify({ commissionOverrideBps }),
    }),
  resolveDispute: (
    token: string,
    bookingId: string,
    payload: { decision: 'RESOLVED_REFUND' | 'RESOLVED_PAYOUT'; refundPercentage: number; adminNote: string },
  ) =>
    adminFetch(`/admin/disputes/${encodeURIComponent(bookingId)}/resolve`, token, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  settlePayoutBatch: (token: string, barberId: string, adminUserId: string) =>
    adminFetch('/admin/payouts/settle-batch', token, {
      method: 'POST',
      body: JSON.stringify({ barberId, adminUserId }),
    }),
};
