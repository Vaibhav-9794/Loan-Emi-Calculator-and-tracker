'use client';

import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Calculator, RotateCcw } from 'lucide-react';
import { calculateEMISummary } from '@/lib/emi';
import { generateAmortizationSchedule } from '@/lib/amortization';
import { formatCurrencyExact } from '@/lib/format';
import { EMIInput } from '@/components/EMIInput';
import { PrincipalInterestPieChart } from '@/components/Charts';
import { AmortizationTable } from '@/components/AmortizationTable';

export default function CalculatorPage() {
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  const [loanAmountStr, setLoanAmountStr] = useState('500000');
  const [interestRateStr, setInterestRateStr] = useState('10.5');
  const [tenureValueStr, setTenureValueStr] = useState('36');
  const [tenureType, setTenureType] = useState<'months' | 'years'>('months');
  const [firstEmiDate, setFirstEmiDate] = useState(todayStr);

  const principal = parseFloat(loanAmountStr);
  const annualInterestRate = parseFloat(interestRateStr);
  const rawTenure = parseFloat(tenureValueStr);

  const validPrincipal = Number.isFinite(principal) && principal > 0 ? principal : 0;
  const validRate =
    Number.isFinite(annualInterestRate) && annualInterestRate >= 0
      ? annualInterestRate
      : 0;

  const tenureMonths = useMemo(() => {
    if (!Number.isFinite(rawTenure) || rawTenure <= 0) return 0;
    const months =
      tenureType === 'years' ? Math.round(rawTenure * 12) : Math.round(rawTenure);
    return Math.min(480, Math.max(1, months));
  }, [rawTenure, tenureType]);

  const errors = useMemo(() => {
    const errs: Record<string, string> = {};
    if (!Number.isFinite(principal) || principal <= 0) {
      errs.amount = 'Enter a positive loan amount.';
    }
    if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0) {
      errs.rate = 'Interest rate must be 0% or greater.';
    }
    if (!Number.isFinite(rawTenure) || rawTenure <= 0) {
      errs.tenure = 'Enter a valid loan tenure.';
    } else if (tenureType === 'years' && rawTenure > 40) {
      errs.tenure = 'Maximum supported tenure is 40 years (480 months).';
    } else if (tenureType === 'months' && rawTenure > 480) {
      errs.tenure = 'Maximum supported tenure is 480 months.';
    }
    if (!firstEmiDate) {
      errs.date = 'Select the first EMI date.';
    }
    return errs;
  }, [principal, annualInterestRate, rawTenure, tenureType, firstEmiDate]);

  const isValidInput = Object.keys(errors).length === 0;

  const summary = useMemo(() => {
    if (!isValidInput) {
      return {
        monthlyEmi: 0,
        totalInterest: 0,
        totalPayment: 0,
        principalPercentage: 0,
        interestPercentage: 0,
      };
    }
    return calculateEMISummary(validPrincipal, validRate, tenureMonths);
  }, [isValidInput, validPrincipal, validRate, tenureMonths]);

  const schedule = useMemo(() => {
    if (!isValidInput) return [];
    return generateAmortizationSchedule(
      validPrincipal,
      validRate,
      tenureMonths,
      firstEmiDate
    );
  }, [isValidInput, validPrincipal, validRate, tenureMonths, firstEmiDate]);

  const handleTenureTypeSwitch = (nextType: 'months' | 'years') => {
    if (nextType === tenureType) return;
    if (Number.isFinite(rawTenure) && rawTenure > 0) {
      if (nextType === 'years') {
        setTenureValueStr(String(Math.max(1, Math.round((rawTenure / 12) * 10) / 10)));
      } else {
        setTenureValueStr(String(Math.max(1, Math.round(rawTenure * 12))));
      }
    }
    setTenureType(nextType);
  };

  const handleReset = () => {
    setLoanAmountStr('500000');
    setInterestRateStr('10.5');
    setTenureValueStr('36');
    setTenureType('months');
    setFirstEmiDate(todayStr);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0b1f3a]">
                  Loan Parameters
                </h2>
                <p className="text-xs text-slate-500">
                  Adjust values to calculate reducing-balance EMI
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <div className="space-y-5">
            <EMIInput
              id="calc-loan-amount"
              label="Loan Amount (₹)"
              prefix="₹"
              value={loanAmountStr}
              onChange={setLoanAmountStr}
              min={1}
              step="1000"
              error={errors.amount}
              showSlider
              sliderMin={10000}
              sliderMax={5000000}
              sliderStep={10000}
              onSliderChange={(val) => setLoanAmountStr(String(val))}
            />

            <EMIInput
              id="calc-interest-rate"
              label="Annual Interest Rate (%)"
              suffix="% p.a."
              value={interestRateStr}
              onChange={setInterestRateStr}
              min={0}
              max={50}
              step="0.1"
              helperText="0% supported"
              error={errors.rate}
              showSlider
              sliderMin={0}
              sliderMax={30}
              sliderStep={0.25}
              onSliderChange={(val) => setInterestRateStr(String(val))}
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="calc-tenure"
                  className="text-sm font-semibold text-[#0b1f3a]"
                >
                  Loan Tenure
                </label>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleTenureTypeSwitch('months')}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      tenureType === 'months'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Months
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTenureTypeSwitch('years')}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      tenureType === 'years'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Years
                  </button>
                </div>
              </div>

              <EMIInput
                id="calc-tenure"
                label=""
                suffix={tenureType === 'years' ? 'Yrs' : 'Mos'}
                value={tenureValueStr}
                onChange={setTenureValueStr}
                min={1}
                max={tenureType === 'years' ? 40 : 480}
                step={tenureType === 'years' ? '0.5' : '1'}
                error={errors.tenure}
                showSlider
                sliderMin={1}
                sliderMax={tenureType === 'years' ? 30 : 360}
                sliderStep={1}
                onSliderChange={(val) => setTenureValueStr(String(val))}
              />
              {isValidInput && (
                <p className="text-xs text-slate-500">
                  Total installments: <strong>{tenureMonths}</strong> months
                </p>
              )}
            </div>

            <EMIInput
              id="calc-first-emi-date"
              label="First EMI Date"
              type="date"
              value={firstEmiDate}
              onChange={setFirstEmiDate}
              error={errors.date}
            />
          </div>
        </div>

        {/* Right Results + Chart Panel */}
        <div className="space-y-6 lg:col-span-7">
          {/* Prominent EMI Result Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#163a63] p-6 text-white shadow-md">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
              Estimated Monthly EMI
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">
              {formatCurrencyExact(summary.monthlyEmi)}
            </p>
            <p className="mt-1 text-xs text-blue-200/90">
              {validRate === 0
                ? 'Zero-interest installment plan (Principal / Tenure)'
                : `Calculated at ${validRate}% p.a. over ${tenureMonths} monthly installments`}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
              <div>
                <p className="text-xs text-blue-200">Principal Amount</p>
                <p className="mt-1 text-lg font-bold tabular-nums">
                  {formatCurrencyExact(isValidInput ? validPrincipal : 0)}
                </p>
                <p className="text-[11px] text-blue-200/80">
                  {summary.principalPercentage.toFixed(1)}% of total
                </p>
              </div>
              <div>
                <p className="text-xs text-blue-200">Total Interest</p>
                <p className="mt-1 text-lg font-bold text-amber-300 tabular-nums">
                  {formatCurrencyExact(summary.totalInterest)}
                </p>
                <p className="text-[11px] text-blue-200/80">
                  {summary.interestPercentage.toFixed(1)}% of total
                </p>
              </div>
              <div>
                <p className="text-xs text-blue-200">Total Payment</p>
                <p className="mt-1 text-lg font-bold text-emerald-300 tabular-nums">
                  {formatCurrencyExact(summary.totalPayment)}
                </p>
                <p className="text-[11px] text-blue-200/80">
                  Principal + Interest
                </p>
              </div>
            </div>
          </div>

          {/* Pie Chart Breakdown */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Principal vs Interest Breakdown
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              Visual split of your total repayment over the loan tenure
            </p>
            <PrincipalInterestPieChart
              principal={isValidInput ? validPrincipal : 0}
              interest={summary.totalInterest}
            />
          </div>
        </div>
      </div>

      {/* Complete Amortization Schedule */}
      <section className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0b1f3a]">
              Monthly Amortization Schedule
            </h2>
            <p className="text-xs text-slate-500">
              Month-wise principal, interest, and remaining balance breakdown
            </p>
          </div>
          {schedule.length > 0 && (
            <span className="text-xs font-semibold text-slate-600">
              {schedule.length} Installments
            </span>
          )}
        </div>

        <AmortizationTable rows={schedule} />
      </section>
    </div>
  );
}
