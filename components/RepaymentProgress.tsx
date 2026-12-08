'use client';

import React from 'react';

interface RepaymentProgressProps {
  percentage: number;
  label?: string;
  sublabel?: string;
  size?: 'sm' | 'md';
}

export function RepaymentProgress({
  percentage,
  label,
  sublabel,
  size = 'md',
}: RepaymentProgressProps) {
  const clamped = Math.max(0, Math.min(100, percentage));

  return (
    <div className="w-full">
      {(label || sublabel) && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-600">
            {label ?? 'Repayment Progress'}
          </span>
          <span className="font-semibold text-[#0b1f3a] tabular-nums">
            {sublabel ?? `${clamped.toFixed(1)}%`}
          </span>
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-100 ${
          size === 'sm' ? 'h-2' : 'h-2.5'
        }`}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            clamped >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
