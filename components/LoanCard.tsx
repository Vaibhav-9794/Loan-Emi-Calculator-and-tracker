'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Calendar,
  Pencil,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/format';
import { RepaymentProgress } from '@/components/RepaymentProgress';
import type { Loan, LoanMetrics } from '@/types/loan';

interface LoanCardProps {
  loan: Loan;
  metrics: LoanMetrics;
  onEdit: (loan: Loan) => void;
  onDelete: (loan: Loan) => void;
}

export function LoanCard({ loan, metrics, onEdit, onDelete }: LoanCardProps) {
  const isCompleted = metrics.computedStatus === 'completed';

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition duration-150 hover:shadow-md">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {loan.type}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isCompleted
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                }`}
              >
                {isCompleted ? 'Completed' : 'Active'}
              </span>
              {metrics.overdueInstallments > 0 && !isCompleted && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  <AlertCircle className="h-3 w-3" />
                  {metrics.overdueInstallments} Overdue
                </span>
              )}
            </div>

            <h3 className="mt-2.5 truncate text-lg font-bold text-[#0b1f3a]">
              {loan.name}
            </h3>

            {loan.lenderName && (
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{loan.lenderName}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(loan)}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600"
              aria-label={`Edit ${loan.name}`}
              title="Edit loan"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(loan)}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
              aria-label={`Delete ${loan.name}`}
              title="Delete loan"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Key Numbers Grid */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Original Amount
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0b1f3a] tabular-nums">
              {formatCurrency(loan.principal)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Monthly EMI
            </p>
            <p className="mt-0.5 text-sm font-bold text-blue-700 tabular-nums">
              {formatCurrency(metrics.monthlyEmi, true)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Outstanding Principal
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0b1f3a] tabular-nums">
              {formatCurrency(metrics.outstandingPrincipal)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              Interest Rate
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-800 tabular-nums">
              {loan.annualInterestRate}% p.a.
            </p>
          </div>
        </div>

        {/* Repayment Progress */}
        <div className="mt-4">
          <RepaymentProgress
            percentage={metrics.progressPercentage}
            label={`${metrics.paidInstallments} / ${loan.tenureMonths} EMIs paid`}
            sublabel={`${metrics.progressPercentage.toFixed(1)}%`}
            size="sm"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span>
            {isCompleted
              ? 'All EMIs paid'
              : metrics.nextEmiDate
              ? `Next EMI: ${formatDate(metrics.nextEmiDate)}`
              : 'No pending EMI'}
          </span>
        </div>

        <Link
          href={`/loans/${loan.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-700"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
