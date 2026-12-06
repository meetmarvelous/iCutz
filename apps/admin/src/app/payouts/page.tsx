'use client';

import React, { useMemo } from 'react';
import { Download } from 'lucide-react';
import { formatNairaFromKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';
import { buildPayoutBatchCsv } from '@/lib/admin-helpers';

export default function AdminPayoutsPage() {
  const { payouts, markPayoutPaid } = useAdminStore();

  const totals = useMemo(() => {
    const cleared = payouts
      .filter((p) => p.status === 'CLEARED')
      .reduce((sum, p) => sum + p.clearedNetKobo, 0);
    const pending = payouts.reduce((sum, p) => sum + p.pendingClearanceKobo, 0);
    const settled = payouts
      .filter((p) => p.status === 'PAID')
      .reduce((sum, p) => sum + p.clearedNetKobo, 0);
    return { cleared, pending, settled };
  }, [payouts]);

  const handleExportCsv = () => {
    const csv = buildPayoutBatchCsv(payouts.filter((p) => p.status === 'CLEARED'));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `icutz-payout-batch-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminShell title="Barber Payouts Ledger">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container border border-outline rounded-md p-4 gap-2 flex flex-col">
          <span className="text-xs text-on-surface-variant">Cleared (24h+ Ready for Batch)</span>
          <span className="font-semibold text-xl tabular-nums">{formatNairaFromKobo(totals.cleared)}</span>
        </div>
        <div className="bg-surface-container border border-outline rounded-md p-4 gap-2 flex flex-col">
          <span className="text-xs text-on-surface-variant">Pending 24h Dispute Window</span>
          <span className="font-semibold text-xl tabular-nums">{formatNairaFromKobo(totals.pending)}</span>
        </div>
        <div className="bg-surface-container border border-outline rounded-md p-4 gap-2 flex flex-col">
          <span className="text-xs text-on-surface-variant">Settled This Cycle</span>
          <span className="font-semibold text-xl tabular-nums text-success">
            {formatNairaFromKobo(totals.settled)}
          </span>
        </div>
      </div>

      <section className="bg-surface-container border border-outline rounded-md">
        <div className="p-4 border-b border-outline flex items-center justify-between gap-3">
          <h2 className="font-semibold text-base text-on-surface">Manual Batch Settlements</h2>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-full border border-outline px-4 py-1.5 text-xs font-medium text-on-surface hover:bg-surface-container-low"
          >
            <Download size={14} /> Export Batch CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline bg-surface">
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Barber</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Bank &amp; Account</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Cleared Jobs</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Net Owed</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Status</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {payouts.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-3 px-4 text-sm font-medium">{entry.barberName}</td>
                  <td className="py-3 px-4 text-xs text-on-surface-variant tabular-nums">
                    {entry.bankName} · {entry.accountNumber}
                  </td>
                  <td className="py-3 px-4 text-xs tabular-nums">{entry.clearedJobsCount}</td>
                  <td className="py-3 px-4 text-sm font-medium tabular-nums text-right">
                    {formatNairaFromKobo(entry.clearedNetKobo)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        entry.status === 'PAID'
                          ? 'bg-surface border border-outline text-success'
                          : 'bg-accent-container text-on-accent-container'
                      }`}
                    >
                      {entry.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {entry.status === 'CLEARED' ? (
                      <button
                        type="button"
                        onClick={() => markPayoutPaid(entry.id)}
                        className="rounded-full bg-primary text-on-primary px-4 py-1.5 text-xs font-medium"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-xs text-on-surface-variant">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminShell>
  );
}
