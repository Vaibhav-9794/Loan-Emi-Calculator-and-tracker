'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { CheckCircle2, Clock, AlertTriangle, CalendarCheck2 } from 'lucide-react';
import {
  formatCurrencyExact,
  formatDate,
  getDisplayPaymentStatus,
} from '@/lib/format';
import type { DisplayPaymentStatus, Loan, Payment } from '@/types/loan';

export interface EnrichedPayment extends Payment {
  loanName: string;
  loanType: string;
  displayStatus: DisplayPaymentStatus;
}

interface PaymentTableProps {
  payments: EnrichedPayment[];
  onMarkPaid: (paymentId: string, paidDate: string) => void;
}

export function enrichPayments(
  payments: Payment[],
  loans: Loan[]
): EnrichedPayment[] {
  const loanMap = new Map(loans.map((l) => [l.id, l]));
  return payments.map((p) => {
    const loan = loanMap.get(p.loanId);
    return {
      ...p,
      loanName: loan?.name ?? 'Unknown Loan',
      loanType: loan?.type ?? 'Loan',
      displayStatus: getDisplayPaymentStatus(p),
    };
  });
}

export function PaymentTable({ payments, onMarkPaid }: PaymentTableProps) {
  const [selectedDates, setSelectedDates] = useState<Record<string, string>>({});
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const getDateForRow = (paymentId: string) =>
    selectedDates[paymentId] ?? todayStr;

  if (payments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        No installments match your current filter.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <tr>
            <th className="whitespace-nowrap px-4 py-3.5">Loan</th>
            <th className="whitespace-nowrap px-4 py-3.5">EMI #</th>
            <th className="whitespace-nowrap px-4 py-3.5">Due Date</th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">Amount</th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Principal
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">
              Interest
            </th>
            <th className="whitespace-nowrap px-4 py-3.5 text-center">
              Status
            </th>
            <th className="whitespace-nowrap px-4 py-3.5">Payment Date</th>
            <th className="whitespace-nowrap px-4 py-3.5 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {payments.map((payment) => {
            const isPaid = payment.status === 'paid';
            const isOverdue = payment.displayStatus === 'overdue';

            return (
              <tr
                key={payment.id}
                className="transition hover:bg-slate-50/75"
              >
                <td className="whitespace-nowrap px-4 py-3.5">
                  <Link
                    href={`/loans/${payment.loanId}`}
                    className="font-semibold text-[#0b1f3a] hover:text-blue-600"
                  >
                    {payment.loanName}
                  </Link>
                  <span className="block text-[11px] text-slate-400">
                    {payment.loanType}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-700 tabular-nums">
                  #{payment.installmentNumber}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                  {formatDate(payment.dueDate)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-[#0b1f3a] tabular-nums">
                  {formatCurrencyExact(payment.amount)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-emerald-700 tabular-nums">
                  {formatCurrencyExact(payment.principalComponent)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-medium text-amber-700 tabular-nums">
                  {formatCurrencyExact(payment.interestComponent)}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-center">
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 className="h-3 w-3" />
                      Paid
                    </span>
                  ) : isOverdue ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                      <AlertTriangle className="h-3 w-3" />
                      Overdue
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                      <Clock className="h-3 w-3" />
                      Pending
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  {isPaid ? (
                    <span className="text-xs font-medium text-emerald-700">
                      {formatDate(payment.paidDate)}
                    </span>
                  ) : (
                    <input
                      type="date"
                      value={getDateForRow(payment.id)}
                      onChange={(e) =>
                        setSelectedDates((prev) => ({
                          ...prev,
                          [payment.id]: e.target.value,
                        }))
                      }
                      aria-label={`Payment date for ${payment.loanName} installment ${payment.installmentNumber}`}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-600"
                    />
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right">
                  {isPaid ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                      <CalendarCheck2 className="h-4 w-4" />
                      Recorded
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onMarkPaid(payment.id, getDateForRow(payment.id))
                      }
                      className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
                    >
                      Mark as Paid
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
