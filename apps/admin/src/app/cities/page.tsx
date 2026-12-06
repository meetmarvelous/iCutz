'use client';

import React, { useState } from 'react';
import { formatNairaFromKobo } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';

export default function AdminCitiesPage() {
  const { cities, toggleCityActive, addCity } = useAdminStore();
  const [cityName, setCityName] = useState('');
  const [areasCsv, setAreasCsv] = useState('');
  const [defaultFee, setDefaultFee] = useState('1500');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityName.trim() || !areasCsv.trim()) return;
    addCity(cityName, areasCsv, Number(defaultFee || 1500));
    setCityName('');
    setAreasCsv('');
  };

  return (
    <AdminShell title="Cities & Geo-Fencing">
      <p className="text-xs text-on-surface-variant">
        Launch cities are configuration-driven so new geo-fenced markets activate without code deployments.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-3">
          {cities.map((city) => (
            <div
              key={city.id}
              className="bg-surface-container border border-outline rounded-md p-4 flex items-center justify-between gap-4"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-base text-on-surface">{city.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      city.isActive
                        ? 'bg-surface border border-outline text-success'
                        : 'bg-surface-container-low text-on-surface-variant'
                    }`}
                  >
                    {city.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant">{city.areas.join(' · ')}</p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  Default fallback home fee: {formatNairaFromKobo(city.defaultHomeSurchargeKobo)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleCityActive(city.id)}
                className="rounded-full border border-outline px-4 py-1.5 text-xs font-medium hover:bg-surface-container-low shrink-0"
              >
                {city.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          ))}
        </div>

        <section className="lg:col-span-5 bg-surface-container border border-outline rounded-md p-5">
          <h2 className="font-semibold text-base text-on-surface mb-4">Add Launch City</h2>
          <form onSubmit={handleAdd} className="flex flex-col gap-3">
            <input
              type="text"
              value={cityName}
              onChange={(e) => setCityName(e.target.value)}
              placeholder="City name (e.g. Ibadan)"
              className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={areasCsv}
              onChange={(e) => setAreasCsv(e.target.value)}
              placeholder="Areas comma-separated (e.g. Bodija, Ring Road)"
              className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm"
            />
            <input
              type="number"
              value={defaultFee}
              onChange={(e) => setDefaultFee(e.target.value)}
              placeholder="Default home fee (₦)"
              className="rounded-sm bg-surface border border-outline px-3 py-2 text-sm tabular-nums"
            />
            <button
              type="submit"
              className="rounded-full bg-primary text-on-primary py-2.5 px-5 text-xs font-medium"
            >
              Activate City
            </button>
          </form>
        </section>
      </div>
    </AdminShell>
  );
}
