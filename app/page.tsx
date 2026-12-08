'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { addMonths, format, parseISO, subMonths, isValid } from 'date-fns';
import {
  Wallet,
  TrendingDown,
  IndianRupee,
  Percent,
  Layers,
  CalendarClock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
} from 'lucide-react';
import { useLoanData } from '@/hooks/useLoanData';
import { useToast } from '@/context/ToastContext';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  getDisplayPaymentStatus,
} from '@/lib/format';
import { roundMoney } from '@/lib/emi';
import { StatCard } from '@/components/StatCard';
import { RepaymentProgress } from '@/components/RepaymentProgress';
import {
  MonthlyEmiBarChart,
  PrincipalInterestPieChart,
  type MonthlyPaymentChartPoint,
} from '@/components/Charts';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';

export default function DashboardPage() {
  const {
    loans,
    payments,
    isInitialized,
    loanMetricsMap,
    markPaymentAsPaid,
    loadSampleData,
  } = useLoanData();
  const { showToast } = useToast();

  const stats = useMemo(() => {
    let totalLoanAmount = 0;
    let totalOutstandingPrincipal = 0;
    let totalPaidPrincipal = 0;
    let totalMonthlyEmi = 0;
    let totalInterest = 0;
    let activeLoans = 0;
    let completedLoans = 0;

    for (const loan of loans) {
      const m = loanMetricsMap[loan.id];
      if (!m) continue;
      totalLoanAmount = roundMoney(totalLoanAmount + loan.principal);
      totalOutstandingPrincipal = roundMoney(
        totalOutstandingPrincipal + m.outstandingPrincipal
      );
      totalPaidPrincipal = roundMoney(totalPaidPrincipal + m.paidPrincipal);
      totalInterest = roundMoney(totalInterest + m.totalInterest);

      if (m.computedStatus === 'active') {
        activeLoans += 1;
        totalMonthlyEmi = roundMoney(totalMonthlyEmi + m.monthlyEmi);
      } else {
        completedLoans += 1;
      }
    }

    const overallProgress =
      totalLoanAmount > 0
        ? Math.min(100, roundMoney((totalPaidPrincipal / totalLoanAmount) * 100))
        : 0;

    const loanMap = new Map(loans.map((l) => [l.id, l]));

    const pendingOrOverdue = payments
      .filter((p) => p.status === 'pending')
      .map((p) => ({
        ...p,
        loanName: loanMap.get(p.loanId)?.name ?? 'Loan',
        displayStatus: getDisplayPaymentStatus(p),
      }))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const recentPaid = payments
      .filter((p) => p.status === 'paid')
      .map((p) => ({
        ...p,
        loanName: loanMap.get(p.loanId)?.name ?? 'Loan',
      }))
      .sort((a, b) => {
        const dateA = a.paidDate ?? a.dueDate;
        const dateB = b.paidDate ?? b.dueDate;
        return dateB.localeCompare(dateA);
      });

    const nextUpcoming = pendingOrOverdue[0] ?? null;

    return {
      totalLoanAmount,
      totalOutstandingPrincipal,
      totalPaidPrincipal,
      totalMonthlyEmi,
      totalInterest,
      activeLoans,
      completedLoans,
      overallProgress,
      pendingOrOverdue,
      recentPaid,
      nextUpcoming,
    };
  }, [loans, payments, loanMetricsMap]);

  const monthlyChartData = useMemo<MonthlyPaymentChartPoint[]>(() => {
    if (payments.length === 0) return [];

    const now = new Date();
    const months: { key: string; label: string }[] = [];
    for (let offset = -4; offset <= 2; offset++) {
      const d = offset < 0 ? subMonths(now, Math.abs(offset)) : addMonths(now, offset);
      months.push({
        key: format(d, 'yyyy-MM'),
        label: format(d, 'MMM yy'),
      });
    }

    const bucketMap = new Map<string, { paid: number; scheduled: number }>();
    for (const m of months) {
      bucketMap.set(m.key, { paid: 0, scheduled: 0 });
    }

    for (const p of payments) {
      const parsed = parseISO(p.dueDate);
      if (!isValid(parsed)) continue;
      const monthKey = format(parsed, 'yyyy-MM');
      const bucket = bucketMap.get(monthKey);
      if (!bucket) continue;
      if (p.status === 'paid') {
        bucket.paid = roundMoney(bucket.paid + p.amount);
      } else {
        bucket.scheduled = roundMoney(bucket.scheduled + p.amount);
      }
    }

    return months.map((m) => {
      const b = bucketMap.get(m.key) ?? { paid: 0, scheduled: 0 };
      return {
        month: m.label,
        paid: b.paid,
        scheduled: b.scheduled,
      };
    });
  }, [payments]);

  if (!isInitialized) {
    return <LoadingState message="Initializing LoanPilot dashboard..." />;
  }

  if (loans.length === 0) {
    return (
      <div className="space-y-6">
        <EmptyState
          icon={Wallet}
          title="No loans tracked yet"
          description="Add your first personal, home, education, or vehicle loan to view live EMI statistics, repayment charts, and payment reminders."
          action={
            <>
              <Link
                href="/loans"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                Add Your First Loan
              </Link>
              <button
                type="button"
                onClick={() => {
                  loadSampleData();
                  showToast('success', 'Demo loans loaded', '3 sample loans have been added.');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Load Sample Data
              </button>
            </>
          }
        />
      </div>
    );
  }

  const handleQuickPay = (paymentId: string, loanName: string, installmentNumber: number) => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const result = markPaymentAsPaid(paymentId, todayStr);
    if (result.ok) {
      showToast(
        'success',
        'EMI marked as paid',
        `${loanName} installment #${installmentNumber} recorded for ${formatDate(todayStr)}.`
      );
    } else {
      showToast('error', 'Unable to record payment', result.error);
    }
  };

  const activeLoanItems = loans.filter(
    (l) => (loanMetricsMap[l.id]?.computedStatus ?? l.status) === 'active'
  );

  return (
    <div className="space-y-6">
      {/* 6 Summary Stat Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Total Loan Amount"
          value={formatCurrency(stats.totalLoanAmount)}
          subtitle={`Across ${loans.length} loan${loans.length === 1 ? '' : 's'}`}
          icon={Wallet}
          accent="navy"
        />
        <StatCard
          title="Outstanding Principal"
          value={formatCurrency(stats.totalOutstandingPrincipal)}
          subtitle={`${formatCurrency(stats.totalPaidPrincipal)} principal repaid`}
          icon={TrendingDown}
          accent="blue"
        />
        <StatCard
          title="Monthly EMI"
          value={formatCurrency(stats.totalMonthlyEmi, true)}
          subtitle={`Combined EMI for ${stats.activeLoans} active loan${stats.activeLoans === 1 ? '' : 's'}`}
          icon={IndianRupee}
          accent="blue"
        />
        <StatCard
          title="Total Interest"
          value={formatCurrency(stats.totalInterest)}
          subtitle="Scheduled lifetime interest"
          icon={Percent}
          accent="orange"
        />
        <StatCard
          title="Active Loans"
          value={String(stats.activeLoans)}
          subtitle={`${stats.completedLoans} completed`}
          icon={Layers}
          accent="green"
        />
        <StatCard
          title="Upcoming EMI"
          value={
            stats.nextUpcoming
              ? formatCurrency(stats.nextUpcoming.amount, true)
              : '₹0'
          }
          subtitle={
            stats.nextUpcoming
              ? `${stats.nextUpcoming.loanName} • ${
                  stats.nextUpcoming.displayStatus === 'overdue' ? 'Overdue since ' : 'Due '
                }${formatDate(stats.nextUpcoming.dueDate)}`
              : 'All installments paid'
          }
          icon={CalendarClock}
          accent={
            stats.nextUpcoming?.displayStatus === 'overdue' ? 'red' : 'orange'
          }
        />
      </section>

      {/* Overall Repayment Progress */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Overall Loan Repayment Progress
            </h2>
            <p className="text-xs text-slate-500">
              Calculated strictly from the principal component of paid installments
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-sm font-bold text-[#0b1f3a] tabular-nums">
              {formatCurrency(stats.totalPaidPrincipal)}
            </span>
            <span className="text-xs text-slate-500">
              {' '}
              of {formatCurrency(stats.totalLoanAmount)} repaid
            </span>
          </div>
        </div>

        <div className="mt-4">
          <RepaymentProgress
            percentage={stats.overallProgress}
            label="Portfolio Principal Repaid"
            sublabel={`${stats.overallProgress.toFixed(1)}%`}
          />
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                Monthly EMI Payments
              </h2>
              <p className="text-xs text-slate-500">
                Paid vs upcoming scheduled EMIs across recent months
              </p>
            </div>
          </div>
          <MonthlyEmiBarChart data={monthlyChartData} />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Principal vs Interest Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Total portfolio principal compared to total scheduled interest
            </p>
          </div>
          <PrincipalInterestPieChart
            principal={stats.totalLoanAmount}
            interest={stats.totalInterest}
          />
        </div>
      </section>

      {/* Upcoming EMIs & Recent Payment History */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming EMI List */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                Upcoming &amp; Due EMIs
              </h2>
              <p className="text-xs text-slate-500">
                Next scheduled installments requiring payment
              </p>
            </div>
            <Link
              href="/payments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.pendingOrOverdue.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 p-6 text-center text-sm font-medium text-emerald-700">
              All scheduled EMIs have been paid!
            </div>
          ) : (
            <div className="space-y-3">
              {stats.pendingOrOverdue.slice(0, 5).map((item) => {
                const isOverdue = item.displayStatus === 'overdue';
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/loans/${item.loanId}`}
                          className="truncate text-sm font-semibold text-[#0b1f3a] hover:text-blue-600"
                        >
                          {item.loanName}
                        </Link>
                        <span className="text-xs font-medium text-slate-500">
                          #{item.installmentNumber}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {isOverdue ? (
                            <AlertTriangle className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {isOverdue ? 'Overdue' : 'Upcoming'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Due on {formatDate(item.dueDate)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-sm font-bold text-[#0b1f3a] tabular-nums">
                        {formatCurrencyExact(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPay(
                            item.id,
                            item.loanName,
                            item.installmentNumber
                          )
                        }
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                      >
                        Mark Paid
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Payment History */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0b1f3a]">
                Recent Payment History
              </h2>
              <p className="text-xs text-slate-500">
                Latest recorded EMI payments
              </p>
            </div>
            <Link
              href="/payments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              <span>Full log</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.recentPaid.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No payments recorded yet.
            </div>
          ) : (
            <div className="space-y-3">
              {stats.recentPaid.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0b1f3a]">
                        {item.loanName}{' '}
                        <span className="font-normal text-slate-500">
                          • EMI #{item.installmentNumber}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        Paid on {formatDate(item.paidDate ?? item.dueDate)}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-emerald-700 tabular-nums">
                      {formatCurrencyExact(item.amount)}
                    </p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      Principal: {formatCurrency(item.principalComponent)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active Loan Summary */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Active Loan Summary
            </h2>
            <p className="text-xs text-slate-500">
              Quick overview of your currently active loans
            </p>
          </div>
          <Link
            href="/loans"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <span>Manage Loans</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {activeLoanItems.length === 0 ? (
          <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
            You have no active loans. Completed loans are available in My Loans.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activeLoanItems.map((loan) => {
              const m = loanMetricsMap[loan.id];
              if (!m) return null;
              return (
                <Link
                  key={loan.id}
                  href={`/loans/${loan.id}`}
                  className="group rounded-xl border border-slate-200 p-4 transition hover:border-blue-300 hover:bg-blue-50/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        {loan.type}
                      </span>
                      <h3 className="truncate text-sm font-bold text-[#0b1f3a] group-hover:text-blue-700">
                        {loan.name}
                      </h3>
                    </div>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                      {loan.annualInterestRate}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between text-xs text-slate-500">
                    <span>
                      EMI:{' '}
                      <strong className="text-[#0b1f3a] tabular-nums">
                        {formatCurrency(m.monthlyEmi, true)}
                      </strong>
                    </span>
                    <span>
                      Bal:{' '}
                      <strong className="text-[#0b1f3a] tabular-nums">
                        {formatCurrency(m.outstandingPrincipal)}
                      </strong>
                    </span>
                  </div>

                  <div className="mt-3">
                    <RepaymentProgress
                      percentage={m.progressPercentage}
                      label={`${m.paidInstallments}/${loan.tenureMonths} paid`}
                      size="sm"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
