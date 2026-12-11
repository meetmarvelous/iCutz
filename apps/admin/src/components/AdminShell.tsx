'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  LayoutDashboard,
  Menu,
  PanelLeftClose,
  ReceiptText,
  Scissors,
  Search,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAdminStore } from './AdminStoreProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Overview', icon: LayoutDashboard },
  { href: '/kyc', label: 'Barber KYC Queue', icon: ShieldCheck, showKycBadge: true },
  { href: '/bookings', label: 'Bookings & Disputes', icon: ReceiptText },
  { href: '/services', label: 'Services & Pricing', icon: Scissors },
  { href: '/payouts', label: 'Payouts', icon: Wallet },
  { href: '/cities', label: 'Cities', icon: Building2 },
  { href: '/users', label: 'Users & Access', icon: Users },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { globalSearch, setGlobalSearch, kycQueue, isLiveApiMode } = useAdminStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingKycCount = kycQueue.filter((k) => k.kycStatus === 'PENDING_APPROVAL').length;

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileMenuOpen(false)}
            className={`flex items-center justify-between gap-2 rounded-sm px-3 py-2 text-sm font-medium transition-colors duration-150 ${
              active
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <Icon size={18} className="shrink-0" />
              {!isCollapsed ? <span className="truncate">{item.label}</span> : null}
            </span>
            {!isCollapsed && item.showKycBadge && pendingKycCount > 0 ? (
              <span className="inline-flex items-center justify-center rounded-full bg-accent-container text-on-accent-container px-2 py-0.5 text-xs font-medium tabular-nums">
                {pendingKycCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen w-full flex bg-surface">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex min-h-screen shrink-0 bg-surface-container border-r border-outline flex-col justify-between p-4 transition-all duration-150 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-md bg-primary text-on-primary inline-flex items-center justify-center font-bold text-sm">
                iC
              </span>
              {!collapsed ? (
                <span className="font-semibold text-lg text-on-surface">iCutz Ops</span>
              ) : null}
            </div>
            <button
              type="button"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setCollapsed((c) => !c)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
          {renderNavLinks(collapsed)}
        </div>

        {!collapsed ? (
          <div className="pt-4 border-t border-outline px-2 flex items-center justify-between gap-2">
            <span className="text-xs text-on-surface-variant">Nigeria · NGN (₦)</span>
            <span className="text-[11px] font-medium text-on-surface-variant">
              {isLiveApiMode ? 'Live API' : 'Preview'}
            </span>
          </div>
        ) : null}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen ? (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] bg-surface-container border-r border-outline min-h-screen flex flex-col justify-between p-4">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-md bg-primary text-on-primary inline-flex items-center justify-center font-bold text-sm">
                    iC
                  </span>
                  <span className="font-semibold text-lg text-on-surface">iCutz Ops</span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-outline text-on-surface"
                >
                  <X size={16} />
                </button>
              </div>
              {renderNavLinks(false)}
            </div>
            <div className="pt-4 border-t border-outline px-2">
              <span className="text-xs text-on-surface-variant">Nigeria · NGN (₦)</span>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 bg-surface border-b border-outline px-5 lg:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Toggle navigation"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container border border-outline text-on-surface"
            >
              <Menu size={18} />
            </button>
            <h1 className="font-semibold text-xl text-on-surface truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-surface-container border border-outline px-3 py-1.5 w-64">
              <Search size={15} className="text-on-surface-variant" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search booking, client, barber..."
                aria-label="Search admin records"
                className="w-full bg-transparent border-0 p-0 text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none"
              />
            </div>

            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary text-on-primary font-medium text-xs shrink-0">
              OA
            </span>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-6 flex flex-col gap-6 max-w-7xl w-full mx-auto">
          <div className="sm:hidden flex items-center gap-2 rounded-full bg-surface-container border border-outline px-3.5 py-2">
            <Search size={15} className="text-on-surface-variant" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search booking, client, barber..."
              aria-label="Search admin records"
              className="w-full bg-transparent border-0 p-0 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none"
            />
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
