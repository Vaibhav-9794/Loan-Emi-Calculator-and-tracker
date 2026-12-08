'use client';

import React, { useSyncExternalStore } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

export interface PrincipalInterestSlice {
  name: string;
  value: number;
  color: string;
}

export interface MonthlyPaymentChartPoint {
  month: string;
  paid: number;
  scheduled: number;
}

const emptySubscribe = () => () => {};
function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

export function PrincipalInterestPieChart({
  principal,
  interest,
}: {
  principal: number;
  interest: number;
}) {
  const mounted = useIsMounted();

  const total = principal + interest;
  const data: PrincipalInterestSlice[] = [
    { name: 'Principal', value: Math.max(0, principal), color: '#1d4ed8' },
    { name: 'Total Interest', value: Math.max(0, interest), color: '#f59e0b' },
  ];

  if (!mounted) {
    return <div className="h-64 w-full animate-pulse rounded-xl bg-slate-100" />;
  }

  if (total <= 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
        No principal or interest data available yet.
      </div>
    );
  }

  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="48%"
            innerRadius={56}
            outerRadius={84}
            paddingAngle={3}
            dataKey="value"
            stroke="none"
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => formatCurrency(Number(value ?? 0), true)}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.08)',
              fontSize: '12px',
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyEmiBarChart({
  data,
}: {
  data: MonthlyPaymentChartPoint[];
}) {
  const mounted = useIsMounted();

  if (!mounted) {
    return <div className="h-64 w-full animate-pulse rounded-xl bg-slate-100" />;
  }

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
        Add a loan to view monthly EMI payment trends.
      </div>
    );
  }

  return (
    <div className="h-64 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactCurrency(Number(v))}
            tick={{ fontSize: 11, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <Tooltip
            formatter={(value, name) => [
              formatCurrency(Number(value ?? 0), true),
              name === 'paid' ? 'Paid EMI' : 'Upcoming / Due EMI',
            ]}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.08)',
              fontSize: '12px',
            }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            wrapperStyle={{ fontSize: '12px', paddingBottom: '12px' }}
            formatter={(val) =>
              val === 'paid' ? 'Paid EMI' : 'Upcoming / Due EMI'
            }
          />
          <Bar
            dataKey="paid"
            stackId="emi"
            fill="#10b981"
            radius={[0, 0, 0, 0]}
            maxBarSize={36}
          />
          <Bar
            dataKey="scheduled"
            stackId="emi"
            fill="#2563eb"
            radius={[6, 6, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
