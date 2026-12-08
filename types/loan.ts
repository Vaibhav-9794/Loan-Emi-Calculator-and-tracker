export type LoanType =
  | 'Personal'
  | 'Home'
  | 'Education'
  | 'Vehicle'
  | 'Business'
  | 'Other';

export const LOAN_TYPES: LoanType[] = [
  'Personal',
  'Home',
  'Education',
  'Vehicle',
  'Business',
  'Other',
];

export type LoanStatus = 'active' | 'completed';

export interface Loan {
  id: string;
  name: string;
  type: LoanType | string;
  lenderName: string;
  principal: number;
  annualInterestRate: number;
  tenureMonths: number;
  startDate: string; // YYYY-MM-DD
  firstEmiDate: string; // YYYY-MM-DD
  createdAt: string; // ISO string
  status: LoanStatus;
}

export type StoredPaymentStatus = 'paid' | 'pending';
export type DisplayPaymentStatus = 'paid' | 'pending' | 'overdue';

export interface Payment {
  id: string;
  loanId: string;
  installmentNumber: number;
  dueDate: string; // YYYY-MM-DD
  amount: number;
  principalComponent: number;
  interestComponent: number;
  paidDate: string | null;
  status: StoredPaymentStatus;
}

export interface AmortizationRow {
  installmentNumber: number;
  dueDate: string; // YYYY-MM-DD
  openingBalance: number;
  emiAmount: number;
  principalComponent: number;
  interestComponent: number;
  closingBalance: number;
}

export interface LoanMetrics {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  paidPrincipal: number;
  paidInterest: number;
  outstandingPrincipal: number;
  paidInstallments: number;
  pendingInstallments: number;
  overdueInstallments: number;
  progressPercentage: number;
  nextEmiDate: string | null;
  nextEmiAmount: number | null;
  computedStatus: LoanStatus;
}

export interface LoanFormData {
  name: string;
  type: LoanType | string;
  lenderName: string;
  principal: number;
  annualInterestRate: number;
  tenureMonths: number;
  startDate: string;
  firstEmiDate: string;
}

export interface ExportPayload {
  app: 'LoanPilot';
  version: string;
  exportedAt: string;
  loans: Loan[];
  payments: Payment[];
}
