'use client';

import React, { useState } from 'react';
import { formatNairaFromKobo, koboToNaira, nairaToKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';

export default function AdminServicesPage() {
  const { services, upsertService, globalCommissionPct, setGlobalCommissionPct } = useAdminStore();

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hair');
  const [priceNgn, setPriceNgn] = useState('4500');
  const [durationMinutes, setDurationMinutes] = useState('30');

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    upsertService({
      id: `svc-${Date.now()}`,
      name: name.trim(),
      category,
      description: `${name.trim()} grooming service`,
      basePriceKobo: nairaToKobo(Number(priceNgn || 0)),
      durationMinutes: Number(durationMinutes || 30),
      isActive: true,
    });
    setName('');
  };

  return (
    <AdminShell title="Services & Pricing">
      {/* Global Commission Control */}
      <section className="bg-surface-container border border-outline rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-base text-on-surface">Global Platform Commission</h2>
          <p className="text-xs text-on-surface-variant">
            Changes apply strictly to new bookings and never retroactively alter existing bookings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={50}
            value={globalCommissionPct}
            onChange={(e) => setGlobalCommissionPct(Number(e.target.value))}
            aria-label="Global commission percentage"
            className="w-20 rounded-sm bg-surface border border-outline px-3 py-2 text-sm tabular-nums text-on-surface"
          />
          <span className="text-sm font-medium text-on-surface">%</span>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-surface-container border border-outline rounded-md">
          {/* Mobile Stacked Service Cards (< md) */}
          <div className="md:hidden divide-y divide-outline">
            {services.map((svc) => (
              <div key={svc.id} className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-on-surface truncate">{svc.name}</p>
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    {svc.category} · {svc.durationMinutes} mins · {formatNairaFromKobo(svc.basePriceKobo)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    upsertService({
                      ...svc,
                      basePriceKobo: nairaToKobo(koboToNaira(svc.basePriceKobo) + 500),
                    })
                  }
                  className="shrink-0 min-h-[36px] rounded-full border border-outline px-3 text-xs font-medium"
                >
                  +₦500
                </button>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline bg-surface">
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Service</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Category</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Duration</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Base Price</th>
                <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Quick Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline">
              {services.map((svc) => (
                <tr key={svc.id}>
                  <td className="py-3 px-4 text-sm font-medium text-on-surface">{svc.name}</td>
                  <td className="py-3 px-4 text-xs text-on-surface-variant">{svc.category}</td>
                  <td className="py-3 px-4 text-xs tabular-nums">{svc.durationMinutes} mins</td>
                  <td className="py-3 px-4 text-sm font-medium tabular-nums text-right">
                    {formatNairaFromKobo(svc.basePriceKobo)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        upsertService({
                          ...svc,
                          basePriceKobo: nairaToKobo(koboToNaira(svc.basePriceKobo) + 500),
                        })
                      }
                      className="rounded-full border border-outline px-3 py-1 text-xs font-medium hover:bg-surface-container-low"
                    >
                      +₦500
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-surface-container border border-outline rounded-md p-5">
          <h2 className="font-semibold text-base text-on-surface mb-4">Add Catalog Service</h2>
          <form onSubmit={handleAddService} className="flex flex-col gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Service name (e.g. Executive Fade)"
              className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm"
              />
              <input
                type="number"
                value={priceNgn}
                onChange={(e) => setPriceNgn(e.target.value)}
                placeholder="Price (₦)"
                className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="number"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="Mins"
                className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-primary text-on-primary py-2.5 px-5 text-xs font-medium hover:opacity-90"
            >
              Add Service
            </button>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}
