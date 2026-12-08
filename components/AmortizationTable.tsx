'use client';

import React from 'react';
import { CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { formatCurrencyExact, formatDate } from '@/lib/format';
import type { AmortizationRow, DisplayPaymentStatus } from '@/types/loan';

export interface AmortizationTableRow extends AmortizationRow {
  status?: DisplayPaymentStatus;
}

interface AmortizationTableProps {
  rows: AmortizationTableRow[];
  showStatus?: boolean;
}

function StatusBadge({ status }: { status: DisplayPaymentStatus }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3 w-3" />
        Paid
      </span>
    );
  }
  if (status === 'overdue') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
        <AlertTriangle className="h-3 w-3" />
        Overdue
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
      <Clock className="h-3 w-3" />
      Pending
    </span>
  );
}

export function AmortizationTable({
  rows,
  showStatus = false,
}: AmortizationTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
        Enter valid loan parameters to generate the amortization schedule.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            <th className="whitespace-nowrap px-4 py-3.5">#</th>
            <th className="whitespace-nowrap px-4 py-3.5">Due Date</th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Opening Balance
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              EMI Amount
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Principal
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Interest
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Closing Balance
            </th>
            {showStatus && (
              <th className="whitespace-nowrap px-4 py-3.5 text-center">
                Status
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.map((row) => (
            <tr
              key={row.installmentNumber}
              className="transition hover:bg-slate-50/80"
            >
              <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700 tabular-nums">
                {row.installmentNumber}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {formatDate(row.dueDate)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right text-slate-700 tabular-nums">
                {formatCurrencyExact(row.openingBalance)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-[#0b1f3a] tabular-nums">
                {formatCurrencyExact(row.emiAmount)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-emerald-700 tabular-nums">
                {formatCurrencyExact(row.principalComponent)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-amber-700 tabular-nums">
                {formatCurrencyExact(row.interestComponent)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-800 tabular-nums">
                {formatCurrencyExact(row.closingBalance)}
              </td>
              {showStatus && (
                <td className="whitespace-nowrap px-4 py-3 text-center">
                  <StatusBadge status={row.status ?? 'pending'} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
