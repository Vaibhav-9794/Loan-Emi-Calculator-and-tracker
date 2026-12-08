'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  CalendarClock,
  Wallet,
} from 'lucide-react';
import { useLoanData } from '@/hooks/useLoanData';
import { useToast } from '@/context/ToastContext';
import { formatCurrencyExact, formatDate } from '@/lib/format';
import { PaymentTable, enrichPayments } from '@/components/PaymentTable';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';

type PaymentFilter = 'all' | 'paid' | 'pending' | 'overdue';

export default function PaymentsPage() {
  const { loans, payments, isInitialized, markPaymentAsPaid } = useLoanData();
  const { showToast } = useToast();

  const [filter, setFilter] = useState<PaymentFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const enriched = useMemo(
    () => enrichPayments(payments, loans),
    [payments, loans]
  );

  const counts = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let overdue = 0;

    for (const p of enriched) {
      if (p.displayStatus === 'paid') paid += 1;
      else if (p.displayStatus === 'overdue') overdue += 1;
      else pending += 1;
    }

    return {
      all: enriched.length,
      paid,
      pending,
      overdue,
    };
  }, [enriched]);

  const upcomingPayments = useMemo(
    () =>
      enriched
        .filter((p) => p.status === 'pending')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [enriched]
  );

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched
      .filter((p) => {
        if (filter !== 'all' && p.displayStatus !== filter) {
          return false;
        }
        if (q && !p.loanName.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Put overdue & pending before paid when viewing 'all', sorted chronologically
        if (a.status !== b.status) {
          return a.status === 'pending' ? -1 : 1;
        }
        if (a.status === 'paid') {
          return (b.paidDate ?? b.dueDate).localeCompare(a.paidDate ?? a.dueDate);
        }
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [enriched, filter, searchQuery]);

  if (!isInitialized) {
    return <LoadingState message="Loading payment records..." />;
  }

  if (loans.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="No installments to track"
        description="Add a loan first to generate monthly EMI installments and track your payment history."
        action={
          <Link
            href="/loans"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Go to My Loans
          </Link>
        }
      />
    );
  }

  const handleMarkPaid = (paymentId: string, paidDate: string) => {
    const target = enriched.find((p) => p.id === paymentId);
    const result = markPaymentAsPaid(paymentId, paidDate);
    if (result.ok) {
      showToast(
        'success',
        'Payment recorded',
        target
          ? `${target.loanName} EMI #${target.installmentNumber} marked paid on ${formatDate(paidDate)}.`
          : 'Installment marked as paid.'
      );
    } else {
      showToast('error', 'Payment not recorded', result.error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Total Installments
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#0b1f3a] tabular-nums">
            {counts.all}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Paid
          </p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.paid}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-700">
            <Clock className="h-3.5 w-3.5" />
            Upcoming Pending
          </p>
          <p className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4 shadow-xs">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase text-rose-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            Overdue
          </p>
          <p className="mt-1.5 text-2xl font-bold text-rose-700 tabular-nums">
            {counts.overdue}
          </p>
        </div>
      </section>

      {/* Upcoming Due Dates Quick Strip */}
      {upcomingPayments.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-[#0b1f3a]">
              Next Scheduled Payment Dates
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingPayments.map((item) => {
              const isOverdue = item.displayStatus === 'overdue';
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 ${
                    isOverdue
                      ? 'border-rose-200 bg-rose-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-[#0b1f3a]">
                      {item.loanName}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isOverdue
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {isOverdue ? 'Overdue' : 'Due'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-bold text-[#0b1f3a] tabular-nums">
                    {formatCurrencyExact(item.amount)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    EMI #{item.installmentNumber} • {formatDate(item.dueDate)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search installments by loan name..."
            aria-label="Search payments by loan name"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 self-start">
          {(
            [
              { key: 'all', label: `All (${counts.all})` },
              { key: 'paid', label: `Paid (${counts.paid})` },
              { key: 'pending', label: `Pending (${counts.pending})` },
              { key: 'overdue', label: `Overdue (${counts.overdue})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === tab.key
                  ? 'bg-[#0b1f3a] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Installments Table */}
      <PaymentTable payments={filteredPayments} onMarkPaid={handleMarkPaid} />
    </div>
  );
}
