'use client';

import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { X } from 'lucide-react';
import { calculateMonthlyEMI } from '@/lib/emi';
import { formatCurrencyExact } from '@/lib/format';
import { LOAN_TYPES, type Loan, type LoanFormData } from '@/types/loan';

interface LoanFormProps {
  open: boolean;
  initialLoan?: Loan | null;
  onSubmit: (data: LoanFormData) => void;
  onCancel: () => void;
}

function LoanFormModalContent({
  initialLoan,
  onSubmit,
  onCancel,
}: Omit<LoanFormProps, 'open'>) {
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [name, setName] = useState(initialLoan?.name ?? '');
  const [type, setType] = useState<string>(initialLoan?.type ?? 'Personal');
  const [lenderName, setLenderName] = useState(initialLoan?.lenderName ?? '');
  const [principalStr, setPrincipalStr] = useState(
    initialLoan ? String(initialLoan.principal) : '100000'
  );
  const [rateStr, setRateStr] = useState(
    initialLoan ? String(initialLoan.annualInterestRate) : '10.5'
  );
  const [tenureStr, setTenureStr] = useState(
    initialLoan ? String(initialLoan.tenureMonths) : '24'
  );
  const [startDate, setStartDate] = useState(initialLoan?.startDate ?? todayStr);
  const [firstEmiDate, setFirstEmiDate] = useState(
    initialLoan?.firstEmiDate ?? todayStr
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const previewEmi = useMemo(() => {
    const p = parseFloat(principalStr);
    const r = parseFloat(rateStr);
    const n = parseInt(tenureStr, 10);
    if (!Number.isFinite(p) || p <= 0 || !Number.isFinite(n) || n <= 0) {
      return 0;
    }
    return calculateMonthlyEMI(p, Number.isFinite(r) && r >= 0 ? r : 0, n);
  }, [principalStr, rateStr, tenureStr]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const principal = parseFloat(principalStr);
    const annualInterestRate = parseFloat(rateStr);
    const tenureMonths = Number(tenureStr);

    if (!name.trim()) nextErrors.name = 'Loan name is required.';
    if (!type.trim()) nextErrors.type = 'Loan type is required.';
    if (!Number.isFinite(principal) || principal <= 0) {
      nextErrors.principal = 'Enter a positive loan amount.';
    }
    if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0) {
      nextErrors.annualInterestRate = 'Interest rate must be 0% or higher.';
    }
    if (!Number.isInteger(tenureMonths) || tenureMonths <= 0 || tenureMonths > 480) {
      nextErrors.tenureMonths = 'Enter a valid tenure in months (1 - 480).';
    }
    if (!startDate) nextErrors.startDate = 'Start date is required.';
    if (!firstEmiDate) nextErrors.firstEmiDate = 'First EMI date is required.';
    if (startDate && firstEmiDate && firstEmiDate < startDate) {
      nextErrors.firstEmiDate = 'First EMI date cannot be earlier than start date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSubmit({
      name: name.trim(),
      type,
      lenderName: lenderName.trim(),
      principal,
      annualInterestRate,
      tenureMonths,
      startDate,
      firstEmiDate,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-form-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2
              id="loan-form-title"
              className="text-lg font-bold text-[#0b1f3a]"
            >
              {initialLoan ? 'Edit Loan' : 'Add New Loan'}
            </h2>
            <p className="text-xs text-slate-500">
              {initialLoan
                ? 'Update loan details and recalculate schedule if needed.'
                : 'Enter loan details to generate EMI schedule and track payments.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Loan Name */}
            <div className="sm:col-span-2">
              <label
                htmlFor="loan-name"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Loan Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Home Renovation Loan"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.name && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.name}
                </p>
              )}
            </div>

            {/* Loan Type */}
            <div>
              <label
                htmlFor="loan-type"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Loan Type <span className="text-rose-500">*</span>
              </label>
              <select
                id="loan-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {LOAN_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.type && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.type}
                </p>
              )}
            </div>

            {/* Lender Name */}
            <div>
              <label
                htmlFor="lender-name"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Lender Name{' '}
                <span className="text-xs font-normal text-slate-400">
                  (Optional)
                </span>
              </label>
              <input
                id="lender-name"
                type="text"
                value={lenderName}
                onChange={(e) => setLenderName(e.target.value)}
                placeholder="e.g., HDFC Bank"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {/* Principal Amount */}
            <div>
              <label
                htmlFor="loan-principal"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Principal Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-principal"
                type="number"
                min="1"
                step="any"
                value={principalStr}
                onChange={(e) => setPrincipalStr(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.principal && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.principal}
                </p>
              )}
            </div>

            {/* Annual Interest Rate */}
            <div>
              <label
                htmlFor="loan-rate"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Annual Interest Rate (%) <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-rate"
                type="number"
                min="0"
                step="0.01"
                value={rateStr}
                onChange={(e) => setRateStr(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.annualInterestRate && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.annualInterestRate}
                </p>
              )}
            </div>

            {/* Loan Tenure */}
            <div>
              <label
                htmlFor="loan-tenure"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Loan Tenure (Months) <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-tenure"
                type="number"
                min="1"
                max="480"
                step="1"
                value={tenureStr}
                onChange={(e) => setTenureStr(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.tenureMonths && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.tenureMonths}
                </p>
              )}
            </div>

            {/* Live EMI Preview */}
            <div className="flex flex-col justify-center rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Estimated Monthly EMI
              </span>
              <span className="mt-0.5 text-lg font-bold text-[#0b1f3a] tabular-nums">
                {formatCurrencyExact(previewEmi)}
              </span>
            </div>

            {/* Start Date */}
            <div>
              <label
                htmlFor="loan-start-date"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                Start Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.startDate && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.startDate}
                </p>
              )}
            </div>

            {/* First EMI Date */}
            <div>
              <label
                htmlFor="loan-first-emi-date"
                className="mb-1 block text-sm font-semibold text-[#0b1f3a]"
              >
                First EMI Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="loan-first-emi-date"
                type="date"
                value={firstEmiDate}
                onChange={(e) => setFirstEmiDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
              {errors.firstEmiDate && (
                <p className="mt-1 text-xs font-medium text-rose-600">
                  {errors.firstEmiDate}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
            >
              {initialLoan ? 'Save Changes' : 'Create Loan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LoanForm({
  open,
  initialLoan,
  onSubmit,
  onCancel,
}: LoanFormProps) {
  if (!open) return null;

  return (
    <LoanFormModalContent
      key={initialLoan?.id ?? 'new-loan'}
      initialLoan={initialLoan}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}
