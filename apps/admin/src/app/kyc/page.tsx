'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { formatNairaFromKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';

export default function AdminKycPage() {
  const { kycQueue, services, approveKyc, rejectKyc } = useAdminStore();
  const [selectedId, setSelectedId] = useState(kycQueue[0]?.id ?? '');
  const [rejectReason, setRejectReason] = useState('');

  const selected = useMemo(
    () => kycQueue.find((k) => k.id === selectedId) ?? kycQueue[0],
    [kycQueue, selectedId],
  );

  return (
    <AdminShell title="Barber KYC Queue">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Queue Table */}
        <section className="lg:col-span-5 bg-surface-container border border-outline rounded-md overflow-hidden">
          <div className="p-4 border-b border-outline">
            <h2 className="font-semibold text-base text-on-surface">Verification Applications</h2>
          </div>
          <div className="divide-y divide-outline">
            {kycQueue.map((item) => {
              const active = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setRejectReason('');
                  }}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors ${
                    active ? 'bg-surface' : 'hover:bg-surface'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-on-surface truncate">{item.fullName}</p>
                    <p className="text-xs text-on-surface-variant truncate">
                      {item.city} · {item.neighbourhood}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium shrink-0 ${
                      item.kycStatus === 'APPROVED'
                        ? 'bg-surface-container border border-outline text-success'
                        : item.kycStatus === 'REJECTED'
                          ? 'bg-error text-on-error'
                          : 'bg-accent-container text-on-accent-container'
                    }`}
                  >
                    {item.kycStatus}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Inspection Drawer */}
        {selected ? (
          <section className="lg:col-span-7 bg-surface-container border border-outline rounded-md p-5 flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline pb-4">
              <div>
                <h3 className="font-semibold text-lg text-on-surface">{selected.fullName}</h3>
                <p className="text-xs text-on-surface-variant">
                  {selected.email} · {selected.phone}
                </p>
              </div>
              <span className="rounded-full bg-surface-container-low px-3 py-1 text-xs font-medium text-on-surface">
                Home Fee: {formatNairaFromKobo(selected.homeServiceSurchargeKobo)} · Radius {selected.serviceRadiusKm}km
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-on-surface-variant">Salon Address</p>
                <p className="text-on-surface font-medium">{selected.salonAddress}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">Verified Payout Bank</p>
                <p className="text-on-surface font-medium tabular-nums">
                  {selected.bankName} · {selected.accountNumber}
                </p>
                <p className="text-xs text-success flex items-center gap-1 pt-0.5">
                  <CheckCircle2 size={12} /> {selected.accountNameVerified}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-on-surface-variant mb-1.5">Bio &amp; Skills</p>
              <p className="text-sm text-on-surface mb-2">{selected.bio}</p>
              <div className="flex flex-wrap gap-2">
                {selected.selectedServiceIds.map((sid) => {
                  const svc = services.find((s) => s.id === sid);
                  return (
                    <span
                      key={sid}
                      className="rounded-full bg-surface border border-outline px-3 py-1 text-xs font-medium text-on-surface"
                    >
                      {svc?.name ?? sid}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Government ID Signed Preview */}
            <div className="bg-surface border border-outline rounded-md p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-xs text-on-surface">
                  Government ID ({selected.governmentIdType})
                </span>
                <span className="text-xs text-on-surface-variant">Encrypted at rest · Short-lived URL</span>
              </div>
              {selected.governmentIdSignedUrl ? (
                <img
                  src={selected.governmentIdSignedUrl}
                  alt={`Uploaded ID preview for ${selected.fullName}`}
                  className="w-full max-h-56 object-cover rounded-sm border border-outline"
                />
              ) : null}
            </div>

            {selected.kycStatus === 'REJECTED' && selected.rejectionReason ? (
              <div className="bg-surface border border-error rounded-md p-3 flex items-start gap-2">
                <ShieldAlert size={16} className="text-error shrink-0 mt-0.5" />
                <p className="text-xs text-error">Rejected: {selected.rejectionReason}</p>
              </div>
            ) : null}

            <div className="flex flex-col gap-3 pt-2 border-t border-outline">
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Rejection reason (required if rejecting ID)..."
                className="w-full rounded-sm bg-surface border border-outline px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (rejectReason.trim().length < 4) return;
                    rejectKyc(selected.id, rejectReason.trim());
                  }}
                  disabled={rejectReason.trim().length < 4}
                  className="rounded-full border border-error text-error px-5 py-2 text-xs font-medium hover:bg-error hover:text-on-error disabled:opacity-40 transition-colors"
                >
                  Reject Application
                </button>
                <button
                  type="button"
                  onClick={() => approveKyc(selected.id)}
                  className="rounded-full bg-primary text-on-primary px-5 py-2 text-xs font-medium hover:opacity-90 transition-opacity"
                >
                  Approve Barber
                </button>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </AdminShell>
  );
}
