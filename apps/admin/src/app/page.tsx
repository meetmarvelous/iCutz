'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { MoreHorizontal } from 'lucide-react';
import { formatNairaFromKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';
import { getBookingStatusBadgeClass } from '@/lib/admin-helpers';

const STATUS_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PENDING_ACCEPTANCE', label: 'Pending' },
  { key: 'DISPUTED', label: 'Disputed' },
  { key: 'COMPLETED', label: 'Completed' },
] as const;

export default function AdminOverviewPage() {
  const { bookings, kycQueue, globalSearch, globalCommissionPct } = useAdminStore();
  const [activeStatus, setActiveStatus] = useState<string>('ALL');

  const pendingKycCount = kycQueue.filter((k) => k.kycStatus === 'PENDING_APPROVAL').length;

  const filteredBookings = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bookings.filter((row) => {
      const matchesStatus = activeStatus === 'ALL' || row.status === activeStatus;
      const matchesQuery =
        !q ||
        row.referenceCode.toLowerCase().includes(q) ||
        row.clientName.toLowerCase().includes(q) ||
        row.barberName.toLowerCase().includes(q) ||
        row.city.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [bookings, activeStatus, globalSearch]);

  return (
    <AdminShell title="Overview & Operations">
      {/* 4 Minimal KPI Stat Cards */}
      <section aria-label="Key performance metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          <article className="bg-surface-container border border-outline rounded-md p-4 flex flex-col justify-between gap-3">
            <span className="text-xs text-on-surface-variant">Gross Merchandise Value (GMV)</span>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold text-xl text-on-surface tabular-nums">₦18,450,000</span>
              <span className="font-medium text-xs text-success tabular-nums">+14.2%</span>
            </div>
          </article>

          <article className="bg-surface-container border border-outline rounded-md p-4 flex flex-col justify-between gap-3">
            <span className="text-xs text-on-surface-variant">Platform Revenue</span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-xl text-on-surface tabular-nums">₦2,767,500</span>
              <span className="text-xs text-on-surface-variant tabular-nums">{globalCommissionPct}% fee</span>
            </div>
          </article>

          <article className="bg-surface-container border border-outline rounded-md p-4 flex flex-col justify-between gap-3">
            <span className="text-xs text-on-surface-variant">Booking Success Rate</span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-xl text-on-surface tabular-nums">94.8%</span>
              <span className="font-medium text-xs text-success tabular-nums">+1.6%</span>
            </div>
          </article>

          <Link
            href="/kyc"
            className="bg-surface-container border border-outline rounded-md p-4 flex flex-col justify-between gap-3 hover:bg-surface transition-colors"
          >
            <span className="text-xs text-on-surface-variant">Pending KYC Approvals</span>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-xl text-on-surface tabular-nums">{pendingKycCount}</span>
              <span className="font-medium text-xs text-accent tabular-nums">Review queue →</span>
            </div>
          </Link>
        </div>
      </section>

      {/* Recent Bookings & Disputes Table */}
      <section className="bg-surface-container border border-outline rounded-md flex flex-col">
        <div className="p-4 border-b border-outline flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="font-semibold text-lg text-on-surface">Recent Bookings &amp; Disputes</h2>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {filteredBookings.length} {filteredBookings.length === 1 ? 'record' : 'records'}
            </span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {STATUS_TABS.map((tab) => {
              const selected = activeStatus === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveStatus(tab.key)}
                  className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface border border-outline text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline bg-surface">
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap">Booking ID</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap">Client</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap">Barber</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap">Service Type</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap">Status</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap text-right">Amount</th>
                <th className="py-3 px-4 font-medium text-xs text-on-surface-variant whitespace-nowrap text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {filteredBookings.map((row) => (
                <tr key={row.id} className="hover:bg-surface transition-colors">
                  <td className="py-3 px-4 font-medium text-xs text-on-surface tabular-nums whitespace-nowrap">
                    {row.referenceCode}
                  </td>
                  <td className="py-3 px-4 text-sm text-on-surface whitespace-nowrap">{row.clientName}</td>
                  <td className="py-3 px-4 text-sm text-on-surface whitespace-nowrap">{row.barberName}</td>
                  <td className="py-3 px-4 text-sm text-on-surface-variant whitespace-nowrap">
                    {row.deliveryMode === 'HOME' ? 'Home' : 'Salon'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${getBookingStatusBadgeClass(row.status)}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-xs text-on-surface tabular-nums text-right whitespace-nowrap">
                    {formatNairaFromKobo(row.totalPaidKobo)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <Link
                      href="/bookings"
                      aria-label={`Manage ${row.referenceCode}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-full text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                    >
                      <MoreHorizontal size={16} />
                    </Link>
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
