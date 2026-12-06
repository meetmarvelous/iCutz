'use client';

import React, { useMemo, useState } from 'react';
import { formatNairaFromKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore, type AdminBookingRow } from '@/components/AdminStoreProvider';
import { getBookingStatusBadgeClass } from '@/lib/admin-helpers';

export default function AdminBookingsPage() {
  const { bookings, cities, globalSearch, resolveDispute, adminCancelBooking } = useAdminStore();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [cityFilter, setCityFilter] = useState('ALL');
  const [disputeTarget, setDisputeTarget] = useState<AdminBookingRow | null>(null);
  const [decision, setDecision] = useState<'RESOLVED_REFUND' | 'RESOLVED_PAYOUT'>('RESOLVED_REFUND');
  const [note, setNote] = useState('');

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (cityFilter !== 'ALL' && b.city !== cityFilter) return false;
      if (!q) return true;
      return (
        b.referenceCode.toLowerCase().includes(q) ||
        b.clientName.toLowerCase().includes(q) ||
        b.barberName.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, cityFilter, globalSearch]);

  return (
    <AdminShell title="Bookings & Disputes">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full bg-surface-container border border-outline px-4 py-2 text-xs font-medium text-on-surface"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING_ACCEPTANCE">PENDING_ACCEPTANCE</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="DISPUTED">DISPUTED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="RESOLVED_REFUND">RESOLVED_REFUND</option>
          <option value="RESOLVED_PAYOUT">RESOLVED_PAYOUT</option>
        </select>

        <select
          aria-label="Filter by city"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-full bg-surface-container border border-outline px-4 py-2 text-xs font-medium text-on-surface"
        >
          <option value="ALL">All Cities</option>
          {cities.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <section className="bg-surface-container border border-outline rounded-md overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline bg-surface">
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">ID</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Client</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Barber</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">City</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Status</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Amount</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {filtered.map((b) => (
              <tr key={b.id}>
                <td className="py-3 px-4 text-xs font-medium tabular-nums">{b.referenceCode}</td>
                <td className="py-3 px-4 text-sm">{b.clientName}</td>
                <td className="py-3 px-4 text-sm">{b.barberName}</td>
                <td className="py-3 px-4 text-xs text-on-surface-variant">{b.city}</td>
                <td className="py-3 px-4">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${getBookingStatusBadgeClass(b.status)}`}>
                    {b.status}
                  </span>
                  {b.disputeReason ? (
                    <p className="text-xs text-error mt-1 max-w-xs">{b.disputeReason}</p>
                  ) : null}
                </td>
                <td className="py-3 px-4 text-xs font-medium tabular-nums text-right">
                  {formatNairaFromKobo(b.totalPaidKobo)}
                </td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-2">
                    {b.status === 'DISPUTED' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDisputeTarget(b);
                          setNote('');
                        }}
                        className="rounded-full bg-primary text-on-primary px-3 py-1 text-xs font-medium"
                      >
                        Resolve Dispute
                      </button>
                    ) : null}
                    {b.status === 'CONFIRMED' || b.status === 'PENDING_ACCEPTANCE' ? (
                      <button
                        type="button"
                        onClick={() => adminCancelBooking(b.id)}
                        className="rounded-full border border-outline px-3 py-1 text-xs font-medium text-on-surface hover:bg-surface-container-low"
                      >
                        Cancel &amp; Refund
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {disputeTarget ? (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-surface-container border border-outline rounded-md p-5 max-w-md w-full flex flex-col gap-4">
            <h3 className="font-semibold text-base text-on-surface">
              Resolve Dispute · {disputeTarget.referenceCode}
            </h3>
            <p className="text-xs text-on-surface-variant">{disputeTarget.disputeReason}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDecision('RESOLVED_REFUND')}
                className={`flex-1 rounded-full py-2 text-xs font-medium border ${
                  decision === 'RESOLVED_REFUND'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-on-surface'
                }`}
              >
                Refund Client
              </button>
              <button
                type="button"
                onClick={() => setDecision('RESOLVED_PAYOUT')}
                className={`flex-1 rounded-full py-2 text-xs font-medium border ${
                  decision === 'RESOLVED_PAYOUT'
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface border-outline text-on-surface'
                }`}
              >
                Release to Barber
              </button>
            </div>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Admin resolution note..."
              className="w-full rounded-sm bg-surface border border-outline p-3 text-sm focus:border-primary focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDisputeTarget(null)}
                className="rounded-full border border-outline px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resolveDispute(disputeTarget.id, decision, note.trim() || 'Resolved by Admin Ops');
                  setDisputeTarget(null);
                }}
                className="rounded-full bg-primary text-on-primary px-4 py-2 text-xs font-medium"
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminShell>
  );
}
