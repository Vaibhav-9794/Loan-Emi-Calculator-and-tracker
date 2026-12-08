'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Pencil,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Percent,
  Wallet,
} from 'lucide-react';
import { useLoanData } from '@/hooks/useLoanData';
import { useToast } from '@/context/ToastContext';
import { generateAmortizationSchedule } from '@/lib/amortization';
import {
  formatCurrency,
  formatCurrencyExact,
  formatDate,
  getDisplayPaymentStatus,
} from '@/lib/format';
import { StatCard } from '@/components/StatCard';
import { RepaymentProgress } from '@/components/RepaymentProgress';
import {
  AmortizationTable,
  type AmortizationTableRow,
} from '@/components/AmortizationTable';
import { LoanForm } from '@/components/LoanForm';
import { ConfirmationDialog } from '@/components/ConfirmationDialog';
import { LoadingState } from '@/components/LoadingState';
import { EmptyState } from '@/components/EmptyState';
import type { LoanFormData } from '@/types/loan';

export default function LoanDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const loanId = typeof params?.id === 'string' ? params.id : '';

  const {
    loans,
    payments,
    isInitialized,
    loanMetricsMap,
    updateLoan,
    deleteLoan,
  } = useLoanData();
  const { showToast } = useToast();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const loan = useMemo(
    () => loans.find((l) => l.id === loanId) ?? null,
    [loans, loanId]
  );

  const loanPayments = useMemo(
    () =>
      payments
        .filter((p) => p.loanId === loanId)
        .sort((a, b) => a.installmentNumber - b.installmentNumber),
    [payments, loanId]
  );

  const amortizationRows = useMemo<AmortizationTableRow[]>(() => {
    if (!loan) return [];
    const schedule = generateAmortizationSchedule(
      loan.principal,
      loan.annualInterestRate,
      loan.tenureMonths,
      loan.firstEmiDate
    );
    const paymentByInstallment = new Map(
      loanPayments.map((p) => [p.installmentNumber, p])
    );

    return schedule.map((row) => {
      const payment = paymentByInstallment.get(row.installmentNumber);
      return {
        ...row,
        status: payment
          ? getDisplayPaymentStatus(payment)
          : getDisplayPaymentStatus({ status: 'pending', dueDate: row.dueDate }),
      };
    });
  }, [loan, loanPayments]);

  if (!isInitialized) {
    return <LoadingState message="Loading loan details..." />;
  }

  if (!loan) {
    return (
      <div className="space-y-4">
        <Link
          href="/loans"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Loans
        </Link>
        <EmptyState
          icon={AlertCircle}
          title="Loan not found"
          description="The requested loan ID does not exist or may have been deleted."
          action={
            <Link
              href="/loans"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Return to My Loans
            </Link>
          }
        />
      </div>
    );
  }

  const metrics = loanMetricsMap[loan.id];
  const isCompleted = metrics?.computedStatus === 'completed';

  const handleEditSubmit = (data: LoanFormData) => {
    const result = updateLoan(loan.id, data);
    if (result.ok) {
      showToast('success', 'Loan updated', `"${data.name}" has been updated.`);
      setIsEditOpen(false);
    } else {
      showToast('error', 'Failed to update loan', result.error);
    }
  };

  const handleConfirmDelete = () => {
    const name = loan.name;
    const result = deleteLoan(loan.id);
    if (result.ok) {
      showToast('success', 'Loan deleted', `"${name}" was removed.`);
      router.push('/loans');
    } else {
      showToast('error', 'Failed to delete loan', result.error);
      setIsDeleteOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/loans"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Loans
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-bold text-[#0b1f3a]">{loan.name}</h2>
            <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {loan.type}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isCompleted
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
              }`}
            >
              {isCompleted ? 'Completed' : 'Active'}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500">
            {loan.lenderName && (
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                {loan.lenderName}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Start: {formatDate(loan.startDate)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              First EMI: {formatDate(loan.firstEmiDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/payments"
            className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
          >
            Track Payments
          </Link>
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => setIsDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Key Metrics */}
      {metrics && (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Original Loan Amount"
              value={formatCurrency(loan.principal)}
              subtitle={`Tenure: ${loan.tenureMonths} months`}
              icon={Wallet}
              accent="navy"
            />
            <StatCard
              title="Outstanding Principal"
              value={formatCurrency(metrics.outstandingPrincipal)}
              subtitle={`${formatCurrency(metrics.paidPrincipal)} principal repaid`}
              icon={IndianRupee}
              accent="blue"
            />
            <StatCard
              title="Monthly EMI"
              value={formatCurrencyExact(metrics.monthlyEmi)}
              subtitle={`Rate: ${loan.annualInterestRate}% p.a.`}
              icon={Percent}
              accent="blue"
            />
            <StatCard
              title="Total Interest"
              value={formatCurrencyExact(metrics.totalInterest)}
              subtitle={`Total payable: ${formatCurrency(metrics.totalPayment)}`}
              icon={Percent}
              accent="orange"
            />
          </section>

          {/* Installment Breakdown & Progress */}
          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="text-base font-bold text-[#0b1f3a]">
                Repayment Progress
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Principal reduced strictly by paid principal components
              </p>
              <RepaymentProgress
                percentage={metrics.progressPercentage}
                label={`${formatCurrency(metrics.paidPrincipal)} repaid of ${formatCurrency(loan.principal)}`}
                sublabel={`${metrics.progressPercentage.toFixed(1)}%`}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 lg:col-span-5">
              <div className="rounded-xl bg-slate-50 p-3.5 text-center">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Total EMIs
                </p>
                <p className="mt-1 text-xl font-bold text-[#0b1f3a] tabular-nums">
                  {loan.tenureMonths}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3.5 text-center">
                <p className="flex items-center justify-center gap-1 text-[11px] font-semibold uppercase text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Paid
                </p>
                <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums">
                  {metrics.paidInstallments}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3.5 text-center">
                <p className="flex items-center justify-center gap-1 text-[11px] font-semibold uppercase text-amber-700">
                  <Clock className="h-3.5 w-3.5" />
                  Pending
                </p>
                <p className="mt-1 text-xl font-bold text-amber-700 tabular-nums">
                  {metrics.pendingInstallments}
                </p>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Amortization Schedule Table */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-bold text-[#0b1f3a]">
            Complete Amortization Schedule
          </h3>
          <p className="text-xs text-slate-500">
            Installment-by-installment breakdown with live payment status
          </p>
        </div>

        <AmortizationTable rows={amortizationRows} showStatus />
      </section>

      <LoanForm
        open={isEditOpen}
        initialLoan={loan}
        onSubmit={handleEditSubmit}
        onCancel={() => setIsEditOpen(false)}
      />

      <ConfirmationDialog
        open={isDeleteOpen}
        title="Delete Loan?"
        description={`Are you sure you want to delete "${loan.name}"? This action cannot be undone.`}
        confirmLabel="Delete Loan"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}
