const ADMIN_API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? '';

async function adminFetch<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  if (!ADMIN_API_URL) {
    throw new Error('NEXT_PUBLIC_API_URL is not configured; running in local preview mode.');
  }
  const res = await fetch(`${ADMIN_API_URL}/v1${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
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
  resolveDispute: (
    token: string,
    bookingId: string,
    payload: { decision: 'RESOLVED_REFUND' | 'RESOLVED_PAYOUT'; refundPercentage: number; adminNote: string },
  ) =>
    adminFetch(`/admin/disputes/${encodeURIComponent(bookingId)}/resolve`, token, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
