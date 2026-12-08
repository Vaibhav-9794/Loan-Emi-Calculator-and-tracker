import { createDemoData } from '@/lib/demoData';
import type { ExportPayload, Loan, Payment } from '@/types/loan';

export const LOANS_STORAGE_KEY = 'loanpilot_loans_v1';
export const PAYMENTS_STORAGE_KEY = 'loanpilot_payments_v1';
export const INIT_FLAG_KEY = 'loanpilot_initialized_v1';
export const APP_VERSION = '1.0.0';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidLoan(item: unknown): item is Loan {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    item.id.trim().length > 0 &&
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.type === 'string' &&
    typeof item.lenderName === 'string' &&
    typeof item.principal === 'number' &&
    Number.isFinite(item.principal) &&
    item.principal > 0 &&
    typeof item.annualInterestRate === 'number' &&
    Number.isFinite(item.annualInterestRate) &&
    item.annualInterestRate >= 0 &&
    typeof item.tenureMonths === 'number' &&
    Number.isInteger(item.tenureMonths) &&
    item.tenureMonths > 0 &&
    typeof item.startDate === 'string' &&
    typeof item.firstEmiDate === 'string' &&
    typeof item.createdAt === 'string' &&
    (item.status === 'active' || item.status === 'completed')
  );
}

export function isValidPayment(item: unknown): item is Payment {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    item.id.trim().length > 0 &&
    typeof item.loanId === 'string' &&
    item.loanId.trim().length > 0 &&
    typeof item.installmentNumber === 'number' &&
    Number.isInteger(item.installmentNumber) &&
    item.installmentNumber > 0 &&
    typeof item.dueDate === 'string' &&
    typeof item.amount === 'number' &&
    Number.isFinite(item.amount) &&
    item.amount >= 0 &&
    typeof item.principalComponent === 'number' &&
    Number.isFinite(item.principalComponent) &&
    item.principalComponent >= 0 &&
    typeof item.interestComponent === 'number' &&
    Number.isFinite(item.interestComponent) &&
    item.interestComponent >= 0 &&
    (item.paidDate === null || typeof item.paidDate === 'string') &&
    (item.status === 'paid' || item.status === 'pending')
  );
}

function safeParseArray<T>(
  raw: string | null,
  validator: (item: unknown) => item is T
): T[] | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(validator);
  } catch {
    return null;
  }
}

export function saveLoansToStorage(loans: Loan[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOANS_STORAGE_KEY, JSON.stringify(loans));
    window.localStorage.setItem(INIT_FLAG_KEY, 'true');
  } catch (err) {
    console.error('Failed to save loans to LocalStorage:', err);
  }
}

export function savePaymentsToStorage(payments: Payment[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(payments));
    window.localStorage.setItem(INIT_FLAG_KEY, 'true');
  } catch (err) {
    console.error('Failed to save payments to LocalStorage:', err);
  }
}

/**
 * Loads loans and payments from LocalStorage.
 * Seeds realistic demo data ONLY on first launch when no initialization flag or stored keys exist.
 * Handles missing or corrupted LocalStorage gracefully without overwriting existing valid data.
 */
export function loadOrInitializeStorage(): {
  loans: Loan[];
  payments: Payment[];
} {
  if (typeof window === 'undefined') {
    return { loans: [], payments: [] };
  }

  const hasInitialized = window.localStorage.getItem(INIT_FLAG_KEY) === 'true';
  const loansRaw = window.localStorage.getItem(LOANS_STORAGE_KEY);
  const paymentsRaw = window.localStorage.getItem(PAYMENTS_STORAGE_KEY);

  // First launch: nothing saved yet and not initialized
  if (!hasInitialized && loansRaw === null && paymentsRaw === null) {
    const demo = createDemoData();
    saveLoansToStorage(demo.loans);
    savePaymentsToStorage(demo.payments);
    return demo;
  }

  const parsedLoans = safeParseArray(loansRaw, isValidLoan);
  const parsedPayments = safeParseArray(paymentsRaw, isValidPayment);

  const loans = parsedLoans ?? [];
  const validLoanIds = new Set(loans.map((l) => l.id));
  const payments = (parsedPayments ?? []).filter((p) =>
    validLoanIds.has(p.loanId)
  );

  // Ensure initialized flag stays set
  if (!hasInitialized) {
    try {
      window.localStorage.setItem(INIT_FLAG_KEY, 'true');
    } catch {
      // Ignore storage quota errors
    }
  }

  return { loans, payments };
}

export function buildExportPayload(loans: Loan[], payments: Payment[]): ExportPayload {
  return {
    app: 'LoanPilot',
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    loans,
    payments,
  };
}

export function validateImportedData(
  rawText: string
):
  | { ok: true; loans: Loan[]; payments: Payment[] }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax. Please select a valid LoanPilot JSON backup file.' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'Invalid backup format: expected a JSON object.' };
  }

  if (!Array.isArray(parsed.loans) || !Array.isArray(parsed.payments)) {
    return {
      ok: false,
      error: 'Invalid backup structure: JSON must contain "loans" and "payments" arrays.',
    };
  }

  const validLoans: Loan[] = [];
  const seenLoanIds = new Set<string>();

  for (let i = 0; i < parsed.loans.length; i++) {
    const candidate = parsed.loans[i];
    if (!isValidLoan(candidate)) {
      return {
        ok: false,
        error: `Invalid loan entry at index ${i}. Check required fields, positive principal, and valid tenure.`,
      };
    }
    if (seenLoanIds.has(candidate.id)) {
      return {
        ok: false,
        error: `Duplicate loan ID "${candidate.id}" found in backup.`,
      };
    }
    seenLoanIds.add(candidate.id);
    validLoans.push(candidate);
  }

  const validPayments: Payment[] = [];
  const seenPaymentKeys = new Set<string>();

  for (let i = 0; i < parsed.payments.length; i++) {
    const candidate = parsed.payments[i];
    if (!isValidPayment(candidate)) {
      return {
        ok: false,
        error: `Invalid payment entry at index ${i}. Check payment fields and status.`,
      };
    }
    if (!seenLoanIds.has(candidate.loanId)) {
      return {
        ok: false,
        error: `Payment at index ${i} references missing loan ID "${candidate.loanId}".`,
      };
    }
    const dedupeKey = `${candidate.loanId}:${candidate.installmentNumber}`;
    if (seenPaymentKeys.has(dedupeKey)) {
      return {
        ok: false,
        error: `Duplicate installment #${candidate.installmentNumber} found for loan "${candidate.loanId}".`,
      };
    }
    seenPaymentKeys.add(dedupeKey);
    validPayments.push(candidate);
  }

  return { ok: true, loans: validLoans, payments: validPayments };
}
