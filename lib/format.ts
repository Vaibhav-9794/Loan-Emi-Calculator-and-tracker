import { format, isValid, parseISO, startOfDay, isBefore } from 'date-fns';
import type { DisplayPaymentStatus, Payment } from '@/types/loan';

/**
 * Formats a numeric amount in Indian Rupee (INR) currency format.
 */
export function formatCurrency(amount: number, showDecimals = false): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safeAmount);
}

/**
 * Formats a numeric amount in Indian Rupee (INR) with exact 2 decimals when fractional,
 * or clean whole numbers when integer, ideal for amortization tables and EMI cards.
 */
export function formatCurrencyExact(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

/**
 * Formats a compact INR amount for chart axes (e.g., ₹1.2L, ₹45K).
 */
export function formatCompactCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safeAmount) >= 10000000) {
    return `₹${(safeAmount / 10000000).toFixed(1)}Cr`;
  }
  if (Math.abs(safeAmount) >= 100000) {
    return `₹${(safeAmount / 100000).toFixed(1)}L`;
  }
  if (Math.abs(safeAmount) >= 1000) {
    return `₹${(safeAmount / 1000).toFixed(1)}K`;
  }
  return `₹${Math.round(safeAmount)}`;
}

/**
 * Formats an ISO or YYYY-MM-DD date string to a readable display format (e.g., "08 Dec 2026").
 */
export function formatDate(dateStr: string | null | undefined, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  try {
    const parsed = parseISO(dateStr);
    if (!isValid(parsed)) return '—';
    return format(parsed, pattern);
  } catch {
    return '—';
  }
}

/**
 * Computes the effective display status of a payment record based on its stored status and due date.
 */
export function getDisplayPaymentStatus(
  payment: Pick<Payment, 'status' | 'dueDate'>,
  referenceDate: Date = new Date()
): DisplayPaymentStatus {
  if (payment.status === 'paid') {
    return 'paid';
  }

  try {
    const due = startOfDay(parseISO(payment.dueDate));
    const today = startOfDay(referenceDate);
    if (isValid(due) && isBefore(due, today)) {
      return 'overdue';
    }
  } catch {
    // Fall back to pending if dueDate cannot be parsed
  }

  return 'pending';
}

/**
 * Generates a stable unique ID using crypto.randomUUID when available, with a safe fallback.
 */
export function generateId(prefix = 'lp'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `${prefix}_${timePart}_${randomPart}`;
}
