'use client';

import React, { useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { CalendarDays, Menu } from 'lucide-react';
import { format } from 'date-fns';

interface NavbarProps {
  onOpenMobileMenu: () => void;
}

const emptySubscribe = () => () => {};

function getPageTitle(pathname: string): { title: string; subtitle: string } {
  if (pathname === '/') {
    return {
      title: 'Dashboard',
      subtitle: 'Overview of your loans, EMIs, and repayment progress',
    };
  }
  if (pathname.startsWith('/calculator')) {
    return {
      title: 'EMI Calculator',
      subtitle: 'Simulate monthly installments and full amortization schedules',
    };
  }
  if (pathname === '/loans') {
    return {
      title: 'My Loans',
      subtitle: 'Manage active and completed personal loan accounts',
    };
  }
  if (pathname.startsWith('/loans/')) {
    return {
      title: 'Loan Details',
      subtitle: 'Repayment breakdown and month-by-month amortization table',
    };
  }
  if (pathname.startsWith('/payments')) {
    return {
      title: 'Payment Tracker',
      subtitle: 'Track installments, due dates, and mark EMIs as paid',
    };
  }
  if (pathname.startsWith('/settings')) {
    return {
      title: 'Settings',
      subtitle: 'Backup, restore, and manage your local application data',
    };
  }
  return {
    title: 'LoanPilot',
    subtitle: 'Loan EMI Calculator & Tracker',
  };
}

export function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const pathname = usePathname();
  const { title, subtitle } = getPageTitle(pathname);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const todayLabel = isClient ? format(new Date(), 'EEE, dd MMM yyyy') : '';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-50 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold text-[#0b1f3a] sm:text-xl">
            {title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 sm:text-sm">
          <CalendarDays className="h-4 w-4 text-blue-600 shrink-0" />
          <span className="whitespace-nowrap">
            {todayLabel || 'Loading date...'}
          </span>
        </div>
      </div>
    </header>
  );
}
