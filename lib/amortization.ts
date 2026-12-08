import { addMonths, format, isValid, parseISO } from 'date-fns';
import { calculateMonthlyEMI, roundMoney } from '@/lib/emi';
import { generateId, getDisplayPaymentStatus } from '@/lib/format';
import type {
  AmortizationRow,
  Loan,
  LoanMetrics,
  Payment,
} from '@/types/loan';

/**
 * Generates a complete month-by-month reducing-balance amortization schedule.
 * - Monthly interest = opening balance * (annualInterestRate / 12 / 100)
 * - Principal component = EMI - interest
 * - Closing balance = opening balance - principal component
 * - Final installment adjusts for accumulated rounding differences so closing balance reaches exactly 0.00.
 * - Handles 0% interest loans without division by zero.
 */
export function generateAmortizationSchedule(
  principal: number,
  annualInterestRate: number,
  tenureMonths: number,
  firstEmiDate: string
): AmortizationRow[] {
  if (
    principal <= 0 ||
    tenureMonths <= 0 ||
    !Number.isFinite(principal) ||
    !Number.isFinite(tenureMonths)
  ) {
    return [];
  }

  const parsedStart = parseISO(firstEmiDate);
  const baseDate = isValid(parsedStart) ? parsedStart : new Date();
  const safeRate =
    Number.isFinite(annualInterestRate) && annualInterestRate > 0
      ? annualInterestRate
      : 0;
  const monthlyRate = safeRate / 12 / 100;
  const baseEmi = calculateMonthlyEMI(principal, safeRate, tenureMonths);

  const schedule: AmortizationRow[] = [];
  let balance = roundMoney(principal);

  for (let i = 1; i <= tenureMonths; i++) {
    const dueDate = format(addMonths(baseDate, i - 1), 'yyyy-MM-dd');
    const openingBalance = roundMoney(balance);

    let interestComponent = 0;
    let principalComponent = 0;
    let emiAmount = 0;

    if (safeRate === 0) {
      interestComponent = 0;
      if (i === tenureMonths) {
        principalComponent = openingBalance;
        emiAmount = openingBalance;
      } else {
        principalComponent = Math.min(openingBalance, baseEmi);
        emiAmount = principalComponent;
      }
    } else {
      interestComponent = roundMoney(openingBalance * monthlyRate);
      if (i === tenureMonths) {
        principalComponent = openingBalance;
        emiAmount = roundMoney(principalComponent + interestComponent);
      } else {
        principalComponent = roundMoney(baseEmi - interestComponent);
        if (principalComponent >= openingBalance) {
          principalComponent = openingBalance;
          emiAmount = roundMoney(principalComponent + interestComponent);
        } else if (principalComponent < 0) {
          principalComponent = 0;
          emiAmount = baseEmi;
        } else {
          emiAmount = baseEmi;
        }
      }
    }

    const closingBalance = roundMoney(Math.max(0, openingBalance - principalComponent));
    balance = closingBalance;

    schedule.push({
      installmentNumber: i,
      dueDate,
      openingBalance,
      emiAmount,
      principalComponent,
      interestComponent,
      closingBalance,
    });
  }

  return schedule;
}

/**
 * Creates initial pending Payment records from a Loan's amortization schedule.
 */
export function createPaymentsForLoan(loan: Loan): Payment[] {
  const schedule = generateAmortizationSchedule(
    loan.principal,
    loan.annualInterestRate,
    loan.tenureMonths,
    loan.firstEmiDate
  );

  return schedule.map((row) => ({
    id: generateId('pay'),
    loanId: loan.id,
    installmentNumber: row.installmentNumber,
    dueDate: row.dueDate,
    amount: row.emiAmount,
    principalComponent: row.principalComponent,
    interestComponent: row.interestComponent,
    paidDate: null,
    status: 'pending',
  }));
}

/**
 * Rebuilds Payment records when a loan is edited, preserving existing paid status and paidDate
 * by installment number when financial terms are modified, or keeping payments intact if unchanged.
 */
export function reconcilePaymentsForLoan(
  updatedLoan: Loan,
  previousLoan: Loan,
  existingPayments: Payment[]
): Payment[] {
  const financialChanged =
    updatedLoan.principal !== previousLoan.principal ||
    updatedLoan.annualInterestRate !== previousLoan.annualInterestRate ||
    updatedLoan.tenureMonths !== previousLoan.tenureMonths ||
    updatedLoan.firstEmiDate !== previousLoan.firstEmiDate;

  if (!financialChanged) {
    return existingPayments;
  }

  const paidByInstallment = new Map<number, Payment>();
  for (const p of existingPayments) {
    if (p.loanId === updatedLoan.id && p.status === 'paid') {
      paidByInstallment.set(p.installmentNumber, p);
    }
  }

  const schedule = generateAmortizationSchedule(
    updatedLoan.principal,
    updatedLoan.annualInterestRate,
    updatedLoan.tenureMonths,
    updatedLoan.firstEmiDate
  );

  return schedule.map((row) => {
    const prevPaid = paidByInstallment.get(row.installmentNumber);
    return {
      id: prevPaid ? prevPaid.id : generateId('pay'),
      loanId: updatedLoan.id,
      installmentNumber: row.installmentNumber,
      dueDate: row.dueDate,
      amount: row.emiAmount,
      principalComponent: row.principalComponent,
      interestComponent: row.interestComponent,
      paidDate: prevPaid ? prevPaid.paidDate : null,
      status: prevPaid ? 'paid' : 'pending',
    };
  });
}

/**
 * Computes accurate dynamic loan metrics using ONLY the principal component of paid installments
 * to reduce outstanding principal (never subtracting the full EMI).
 */
export function computeLoanMetrics(
  loan: Loan,
  loanPayments: Payment[],
  referenceDate: Date = new Date()
): LoanMetrics {
  const sortedPayments = [...loanPayments].sort(
    (a, b) => a.installmentNumber - b.installmentNumber
  );

  const monthlyEmi = calculateMonthlyEMI(
    loan.principal,
    loan.annualInterestRate,
    loan.tenureMonths
  );

  let paidPrincipal = 0;
  let paidInterest = 0;
  let totalInterest = 0;
  let paidInstallments = 0;
  let pendingInstallments = 0;
  let overdueInstallments = 0;
  let nextPending: Payment | null = null;

  for (const payment of sortedPayments) {
    totalInterest = roundMoney(totalInterest + payment.interestComponent);
    if (payment.status === 'paid') {
      paidInstallments += 1;
      paidPrincipal = roundMoney(paidPrincipal + payment.principalComponent);
      paidInterest = roundMoney(paidInterest + payment.interestComponent);
    } else {
      pendingInstallments += 1;
      if (getDisplayPaymentStatus(payment, referenceDate) === 'overdue') {
        overdueInstallments += 1;
      }
      if (!nextPending) {
        nextPending = payment;
      }
    }
  }

  // Fallback if payments array hasn't been synced for any reason
  const totalPaymentCount = sortedPayments.length || loan.tenureMonths;
  if (sortedPayments.length === 0) {
    const schedule = generateAmortizationSchedule(
      loan.principal,
      loan.annualInterestRate,
      loan.tenureMonths,
      loan.firstEmiDate
    );
    totalInterest = schedule.reduce(
      (sum, r) => roundMoney(sum + r.interestComponent),
      0
    );
    pendingInstallments = loan.tenureMonths;
  }

  const outstandingPrincipal = roundMoney(
    Math.max(0, loan.principal - paidPrincipal)
  );
  const totalPayment = roundMoney(loan.principal + totalInterest);
  const progressPercentage =
    loan.principal > 0
      ? Math.min(100, roundMoney((paidPrincipal / loan.principal) * 100))
      : 0;

  const isCompleted =
    (totalPaymentCount > 0 && paidInstallments >= totalPaymentCount) ||
    outstandingPrincipal <= 0.01;

  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
    paidPrincipal,
    paidInterest,
    outstandingPrincipal: isCompleted ? 0 : outstandingPrincipal,
    paidInstallments,
    pendingInstallments,
    overdueInstallments,
    progressPercentage: isCompleted ? 100 : progressPercentage,
    nextEmiDate: nextPending ? nextPending.dueDate : null,
    nextEmiAmount: nextPending ? nextPending.amount : null,
    computedStatus: isCompleted ? 'completed' : 'active',
  };
}
