'use client';

import React, { useMemo } from 'react';
import { evaluateBarberRatingPolicy, evaluateBarberStrikePolicy } from '@icutz/shared';
import { AdminShell } from '@/components/AdminShell';
import { useAdminStore } from '@/components/AdminStoreProvider';

export default function AdminUsersPage() {
  const { users, globalSearch, toggleUserSuspend, setBarberCommissionOverride } = useAdminStore();

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return users.filter(
      (u) =>
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q),
    );
  }, [users, globalSearch]);

  return (
    <AdminShell title="Users & Access Control">
      <p className="text-xs text-on-surface-variant">
        Suspending an account immediately revokes active JWT/session tokens and blocks re-login.
      </p>

      {/* Mobile Stacked Cards (< md) */}
      <section className="md:hidden flex flex-col gap-3">
        {filtered.map((user) => (
          <article
            key={user.id}
            className="bg-surface-container border border-outline rounded-md p-4 flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-on-surface truncate">{user.fullName}</p>
                <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
                  user.status === 'ACTIVE'
                    ? 'bg-surface border border-outline text-success'
                    : 'bg-error text-on-error'
                }`}
              >
                {user.status}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span className="font-medium text-on-surface">{user.role}</span>
              <span className="tabular-nums">
                {user.completedJobs} jobs{user.rollingRating ? ` · ${user.rollingRating.toFixed(1)}★` : ''}
              </span>
            </div>

            <button
              type="button"
              onClick={() => toggleUserSuspend(user.id)}
              className={`w-full min-h-[40px] rounded-full text-xs font-medium border ${
                user.status === 'ACTIVE'
                  ? 'border-error text-error'
                  : 'border-outline text-on-surface'
              }`}
            >
              {user.status === 'ACTIVE' ? 'Suspend Account' : 'Unsuspend Account'}
            </button>
          </article>
        ))}
      </section>

      <section className="hidden md:block bg-surface-container border border-outline rounded-md overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-outline bg-surface">
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">User</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Role</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Trust Signals</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Commission Override</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant">Account</th>
              <th className="py-3 px-4 text-xs font-medium text-on-surface-variant text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline">
            {filtered.map((user) => {
              const strikeAlert = evaluateBarberStrikePolicy(user.strikes30d).shouldSuspend;
              const ratingAlert =
                user.rollingRating !== undefined &&
                evaluateBarberRatingPolicy({
                  rollingRating: user.rollingRating,
                  completedJobsCount: user.completedJobs,
                }).shouldSuspend;

              return (
                <tr key={user.id}>
                  <td className="py-3 px-4">
                    <p className="text-sm font-medium text-on-surface">{user.fullName}</p>
                    <p className="text-xs text-on-surface-variant">{user.email} · {user.phone}</p>
                  </td>
                  <td className="py-3 px-4 text-xs font-medium">{user.role}</td>
                  <td className="py-3 px-4 text-xs tabular-nums">
                    {user.role.startsWith('BARBER') ? (
                      <div className="flex flex-col gap-0.5">
                        <span>
                          {user.completedJobs} jobs ·{' '}
                          {user.rollingRating ? `${user.rollingRating.toFixed(1)}★` : 'New'}
                        </span>
                        <span className={strikeAlert || ratingAlert ? 'text-error font-medium' : 'text-on-surface-variant'}>
                          Strikes (30d): {user.strikes30d}/3
                        </span>
                      </div>
                    ) : (
                      <span className="text-on-surface-variant">{user.completedJobs} bookings</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs tabular-nums">
                    {user.role === 'BARBER_VERIFIED' ? (
                      <select
                        aria-label={`Commission override for ${user.fullName}`}
                        value={user.commissionOverrideBps ?? ''}
                        onChange={(e) =>
                          setBarberCommissionOverride(
                            user.id,
                            e.target.value ? Number(e.target.value) : undefined,
                          )
                        }
                        className="rounded-sm bg-surface border border-outline px-2 py-1 text-xs"
                      >
                        <option value="">Global (15%)</option>
                        <option value="1200">12%</option>
                        <option value="1000">10%</option>
                        <option value="1800">18%</option>
                      </select>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        user.status === 'ACTIVE'
                          ? 'bg-surface border border-outline text-success'
                          : 'bg-error text-on-error'
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleUserSuspend(user.id)}
                      className={`rounded-full px-4 py-1.5 text-xs font-medium border ${
                        user.status === 'ACTIVE'
                          ? 'border-error text-error hover:bg-error hover:text-on-error'
                          : 'border-outline text-on-surface hover:bg-surface-container-low'
                      }`}
                    >
                      {user.status === 'ACTIVE' ? 'Suspend' : 'Unsuspend'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </AdminShell>
  );
}
