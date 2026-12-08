'use client';

import React from 'react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'blue' | 'navy' | 'green' | 'orange' | 'red';
}

const ACCENT_MAP = {
  blue: 'bg-blue-50 text-blue-600 border-blue-100',
  navy: 'bg-[#0b1f3a]/10 text-[#0b1f3a] border-slate-200',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
  orange: 'bg-amber-50 text-amber-600 border-amber-100',
  red: 'bg-rose-50 text-rose-600 border-rose-100',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'blue',
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition duration-150 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-[#0b1f3a] tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 truncate text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${ACCENT_MAP[accent]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
