import { addDays, format, subDays, subMonths } from 'date-fns';
import { createPaymentsForLoan } from '@/lib/amortization';
import type { Loan, Payment } from '@/types/loan';

/**
 * Creates initial realistic demo loans and payment records on first launch only.
 */
export function createDemoData(referenceDate: Date = new Date()): {
  loans: Loan[];
  payments: Payment[];
} {
  const personalFirstEmi = subMonths(subDays(referenceDate, 5), 6);
  const personalStart = subMonths(personalFirstEmi, 1);

  const bikeFirstEmi = subMonths(addDays(referenceDate, 6), 4);
  const bikeStart = subMonths(bikeFirstEmi, 1);

  const educationFirstEmi = subMonths(addDays(referenceDate, 14), 3);
  const educationStart = subMonths(educationFirstEmi, 1);

  const nowIso = referenceDate.toISOString();

  const loans: Loan[] = [
    {
      id: 'loan_demo_personal',
      name: 'Personal Loan',
      type: 'Personal',
      lenderName: 'HDFC Bank',
      principal: 200000,
      annualInterestRate: 11,
      tenureMonths: 36,
      startDate: format(personalStart, 'yyyy-MM-dd'),
      firstEmiDate: format(personalFirstEmi, 'yyyy-MM-dd'),
      createdAt: nowIso,
      status: 'active',
    },
    {
      id: 'loan_demo_bike',
      name: 'Bike Loan',
      type: 'Vehicle',
      lenderName: 'ICICI Auto Finance',
      principal: 80000,
      annualInterestRate: 9.5,
      tenureMonths: 24,
      startDate: format(bikeStart, 'yyyy-MM-dd'),
      firstEmiDate: format(bikeFirstEmi, 'yyyy-MM-dd'),
      createdAt: nowIso,
      status: 'active',
    },
    {
      id: 'loan_demo_education',
      name: 'Education Loan',
      type: 'Education',
      lenderName: 'SBI Scholar',
      principal: 300000,
      annualInterestRate: 8.5,
      tenureMonths: 60,
      startDate: format(educationStart, 'yyyy-MM-dd'),
      firstEmiDate: format(educationFirstEmi, 'yyyy-MM-dd'),
      createdAt: nowIso,
      status: 'active',
    },
  ];

  const paidCutoffByLoan: Record<string, number> = {
    loan_demo_personal: 6, // 6 paid, installment #7 due 5 days ago (overdue)
    loan_demo_bike: 4, // 4 paid, installment #5 due in 6 days (upcoming)
    loan_demo_education: 3, // 3 paid, installment #4 due in 14 days (upcoming)
  };

  const payments: Payment[] = [];

  for (const loan of loans) {
    const generated = createPaymentsForLoan(loan);
    const paidCount = paidCutoffByLoan[loan.id] ?? 0;

    for (const payment of generated) {
      if (payment.installmentNumber <= paidCount) {
        payments.push({
          ...payment,
          status: 'paid',
          paidDate: payment.dueDate,
        });
      } else {
        payments.push(payment);
      }
    }
  }

  return { loans, payments };
}
