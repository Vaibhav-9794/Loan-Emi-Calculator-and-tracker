'use client';

import { useLoanContext } from '@/context/LoanContext';

/**
 * Custom React hook providing shared access to loans, payments, metrics, and LocalStorage-backed actions.
 */
export function useLoanData() {
  return useLoanContext();
}
