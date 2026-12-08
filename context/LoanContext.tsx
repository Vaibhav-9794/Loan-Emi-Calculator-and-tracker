'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  computeLoanMetrics,
  createPaymentsForLoan,
  reconcilePaymentsForLoan,
} from '@/lib/amortization';
import { createDemoData } from '@/lib/demoData';
import { generateId } from '@/lib/format';
import {
  loadOrInitializeStorage,
  saveLoansToStorage,
  savePaymentsToStorage,
} from '@/lib/storage';
import type {
  Loan,
  LoanFormData,
  LoanMetrics,
  Payment,
} from '@/types/loan';

interface ActionResult {
  ok: boolean;
  error?: string;
  loan?: Loan;
}

interface LoanContextValue {
  loans: Loan[];
  payments: Payment[];
  isInitialized: boolean;
  loanMetricsMap: Record<string, LoanMetrics>;
  addLoan: (data: LoanFormData) => ActionResult;
  updateLoan: (loanId: string, data: LoanFormData) => ActionResult;
  deleteLoan: (loanId: string) => ActionResult;
  markPaymentAsPaid: (paymentId: string, paidDate: string) => ActionResult;
  importAllData: (newLoans: Loan[], newPayments: Payment[]) => void;
  resetAllData: () => void;
  loadSampleData: () => void;
}

const LoanContext = createContext<LoanContextValue | undefined>(undefined);

function syncLoanStatuses(loans: Loan[], payments: Payment[]): Loan[] {
  const paymentsByLoan = new Map<string, Payment[]>();
  for (const payment of payments) {
    const list = paymentsByLoan.get(payment.loanId) ?? [];
    list.push(payment);
    paymentsByLoan.set(payment.loanId, list);
  }

  return loans.map((loan) => {
    const loanPayments = paymentsByLoan.get(loan.id) ?? [];
    const metrics = computeLoanMetrics(loan, loanPayments);
    if (loan.status !== metrics.computedStatus) {
      return { ...loan, status: metrics.computedStatus };
    }
    return loan;
  });
}

function validateLoanFormData(data: LoanFormData): string | null {
  if (!data.name.trim()) return 'Loan name is required.';
  if (!data.type.trim()) return 'Loan type is required.';
  if (!Number.isFinite(data.principal) || data.principal <= 0) {
    return 'Principal amount must be greater than zero.';
  }
  if (!Number.isFinite(data.annualInterestRate) || data.annualInterestRate < 0) {
    return 'Annual interest rate cannot be negative.';
  }
  if (!Number.isInteger(data.tenureMonths) || data.tenureMonths <= 0) {
    return 'Loan tenure must be a positive whole number of months.';
  }
  if (!data.startDate) return 'Start date is required.';
  if (!data.firstEmiDate) return 'First EMI date is required.';
  return null;
}

interface StoreSnapshot {
  loans: Loan[];
  payments: Payment[];
  isInitialized: boolean;
}

const SERVER_SNAPSHOT: StoreSnapshot = {
  loans: [],
  payments: [],
  isInitialized: false,
};

let clientSnapshot: StoreSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): StoreSnapshot {
  return clientSnapshot;
}

function getServerSnapshot(): StoreSnapshot {
  return SERVER_SNAPSHOT;
}

function setStoreData(nextLoans: Loan[], nextPayments: Payment[]) {
  clientSnapshot = {
    loans: nextLoans,
    payments: nextPayments,
    isInitialized: true,
  };
  saveLoansToStorage(nextLoans);
  savePaymentsToStorage(nextPayments);
  emitChange();
}

export function LoanProvider({ children }: { children: React.ReactNode }) {
  const { loans, payments, isInitialized } = useSyncExternalStore(
    subscribeStore,
    getClientSnapshot,
    getServerSnapshot
  );

  // Initialize from LocalStorage once on client mount without calling React setState synchronously in effect
  useEffect(() => {
    if (clientSnapshot.isInitialized) return;
    const { loans: loadedLoans, payments: loadedPayments } =
      loadOrInitializeStorage();
    const syncedLoans = syncLoanStatuses(loadedLoans, loadedPayments);
    clientSnapshot = {
      loans: syncedLoans,
      payments: loadedPayments,
      isInitialized: true,
    };
    emitChange();
  }, []);

  const loanMetricsMap = useMemo(() => {
    const grouped = new Map<string, Payment[]>();
    for (const payment of payments) {
      const arr = grouped.get(payment.loanId) ?? [];
      arr.push(payment);
      grouped.set(payment.loanId, arr);
    }

    const map: Record<string, LoanMetrics> = {};
    for (const loan of loans) {
      map[loan.id] = computeLoanMetrics(loan, grouped.get(loan.id) ?? []);
    }
    return map;
  }, [loans, payments]);

  const addLoan = useCallback(
    (data: LoanFormData): ActionResult => {
      const validationError = validateLoanFormData(data);
      if (validationError) {
        return { ok: false, error: validationError };
      }

      const newLoan: Loan = {
        id: generateId('loan'),
        name: data.name.trim(),
        type: data.type.trim(),
        lenderName: data.lenderName.trim(),
        principal: data.principal,
        annualInterestRate: data.annualInterestRate,
        tenureMonths: data.tenureMonths,
        startDate: data.startDate,
        firstEmiDate: data.firstEmiDate,
        createdAt: new Date().toISOString(),
        status: 'active',
      };

      const newPayments = createPaymentsForLoan(newLoan);
      const nextLoans = [...loans, newLoan];
      const nextPayments = [...payments, ...newPayments];
      setStoreData(nextLoans, nextPayments);

      return { ok: true, loan: newLoan };
    },
    [loans, payments]
  );

  const updateLoan = useCallback(
    (loanId: string, data: LoanFormData): ActionResult => {
      const existing = loans.find((l) => l.id === loanId);
      if (!existing) {
        return { ok: false, error: 'Loan not found.' };
      }

      const validationError = validateLoanFormData(data);
      if (validationError) {
        return { ok: false, error: validationError };
      }

      const updatedLoan: Loan = {
        ...existing,
        name: data.name.trim(),
        type: data.type.trim(),
        lenderName: data.lenderName.trim(),
        principal: data.principal,
        annualInterestRate: data.annualInterestRate,
        tenureMonths: data.tenureMonths,
        startDate: data.startDate,
        firstEmiDate: data.firstEmiDate,
      };

      const otherPayments = payments.filter((p) => p.loanId !== loanId);
      const existingLoanPayments = payments.filter((p) => p.loanId === loanId);
      const reconciledLoanPayments = reconcilePaymentsForLoan(
        updatedLoan,
        existing,
        existingLoanPayments
      );

      const nextPayments = [...otherPayments, ...reconciledLoanPayments];
      const rawNextLoans = loans.map((l) => (l.id === loanId ? updatedLoan : l));
      const nextLoans = syncLoanStatuses(rawNextLoans, nextPayments);

      setStoreData(nextLoans, nextPayments);
      return { ok: true, loan: nextLoans.find((l) => l.id === loanId) };
    },
    [loans, payments]
  );

  const deleteLoan = useCallback(
    (loanId: string): ActionResult => {
      const exists = loans.some((l) => l.id === loanId);
      if (!exists) {
        return { ok: false, error: 'Loan not found.' };
      }

      const nextLoans = loans.filter((l) => l.id !== loanId);
      const nextPayments = payments.filter((p) => p.loanId !== loanId);
      setStoreData(nextLoans, nextPayments);

      return { ok: true };
    },
    [loans, payments]
  );

  const markPaymentAsPaid = useCallback(
    (paymentId: string, paidDate: string): ActionResult => {
      const target = payments.find((p) => p.id === paymentId);
      if (!target) {
        return { ok: false, error: 'Installment record not found.' };
      }
      if (target.status === 'paid') {
        return {
          ok: false,
          error: `Installment #${target.installmentNumber} has already been marked as paid.`,
        };
      }
      if (!paidDate) {
        return { ok: false, error: 'Please select a valid payment date.' };
      }

      const nextPayments: Payment[] = payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              status: 'paid',
              paidDate,
            }
          : p
      );

      const nextLoans = syncLoanStatuses(loans, nextPayments);
      setStoreData(nextLoans, nextPayments);
      return { ok: true };
    },
    [loans, payments]
  );

  const importAllData = useCallback((newLoans: Loan[], newPayments: Payment[]) => {
    const synced = syncLoanStatuses(newLoans, newPayments);
    setStoreData(synced, newPayments);
  }, []);

  const resetAllData = useCallback(() => {
    setStoreData([], []);
  }, []);

  const loadSampleData = useCallback(() => {
    const demo = createDemoData();
    const synced = syncLoanStatuses(demo.loans, demo.payments);
    setStoreData(synced, demo.payments);
  }, []);

  const value = useMemo(
    () => ({
      loans,
      payments,
      isInitialized,
      loanMetricsMap,
      addLoan,
      updateLoan,
      deleteLoan,
      markPaymentAsPaid,
      importAllData,
      resetAllData,
      loadSampleData,
    }),
    [
      loans,
      payments,
      isInitialized,
      loanMetricsMap,
      addLoan,
      updateLoan,
      deleteLoan,
      markPaymentAsPaid,
      importAllData,
      resetAllData,
      loadSampleData,
    ]
  );

  return <LoanContext.Provider value={value}>{children}</LoanContext.Provider>;
}

export function useLoanContext(): LoanContextValue {
  const ctx = useContext(LoanContext);
  if (!ctx) {
    throw new Error('useLoanContext must be used within a LoanProvider');
  }
  return ctx;
}
