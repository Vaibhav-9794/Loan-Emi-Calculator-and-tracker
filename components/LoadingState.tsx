'use client';

import React from 'react';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = 'Loading your loan data...',
}: LoadingStateProps) {
  return (
    <div className="space-y-6 py-4">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="mt-4 h-7 w-36 rounded bg-slate-200" />
            <div className="mt-3 h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
