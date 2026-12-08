'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Calculator,
  Wallet,
  CalendarCheck,
  Settings,
  ChevronLeft,
  ChevronRight,
  Landmark,
  X,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'EMI Calculator', href: '/calculator', icon: Calculator },
  { label: 'My Loans', href: '/loans', icon: Wallet },
  { label: 'Payment Tracker', href: '/payments', icon: CalendarCheck },
  { label: 'Settings', href: '/settings', icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderLinks = (isCollapsed: boolean, onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1.5 px-3 py-4" aria-label="Main navigation">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = isRouteActive(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={isCollapsed ? item.label : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
              active
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/30'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            } ${isCollapsed ? 'justify-center px-2' : ''}`}
          >
            <Icon
              className={`h-5 w-5 shrink-0 transition-transform duration-150 ${
                active ? 'text-white' : 'text-slate-400 group-hover:text-white'
              }`}
            />
            {!isCollapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Fixed/Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 bg-[#0b1f3a] text-white border-r border-slate-800/60 transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 items-center border-b border-white/10 px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
              <Landmark className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-base font-bold tracking-tight text-white">
                  LoanPilot
                </span>
                <span className="block text-[11px] font-medium text-blue-300/80">
                  EMI &amp; Loan Tracker
                </span>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        {renderLinks(collapsed)}

        {/* Footer / Expand trigger */}
        <div className="border-t border-white/10 p-3">
          {collapsed ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex w-full items-center justify-center rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          ) : (
            <div className="rounded-xl bg-white/5 px-3 py-2.5 text-xs text-slate-300">
              <p className="font-semibold text-white">Offline Local Storage</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Your data stays private in your browser.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0b1f3a] text-white shadow-2xl transition-transform duration-200 lg:hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-white">
                LoanPilot
              </span>
              <span className="block text-[11px] font-medium text-blue-300/80">
                EMI &amp; Loan Tracker
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {renderLinks(false, onCloseMobile)}

        <div className="border-t border-white/10 p-4 text-xs text-slate-400">
          <p className="font-medium text-slate-200">LoanPilot v1.0</p>
          <p className="mt-0.5">Personal Loan &amp; EMI Manager (INR)</p>
        </div>
      </aside>
    </>
  );
}
