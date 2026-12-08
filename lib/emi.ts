/**
 * Monetary rounding to 2 decimal places using standard half-up precision guard.
 */
export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates the monthly EMI using the standard reducing-balance formula:
 *   EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * where P = principal, r = monthly interest rate (annualRate / 12 / 100), n = tenure in months.
 *
 * Handles zero-interest loans (r = 0) separately as P / n to avoid division by zero.
 */
export function calculateMonthlyEMI(
  principal: number,
  annualInterestRate: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0 || !Number.isFinite(principal) || !Number.isFinite(tenureMonths)) {
    return 0;
  }

  const safeRate = Number.isFinite(annualInterestRate) && annualInterestRate > 0 ? annualInterestRate : 0;
  if (safeRate === 0) {
    return roundMoney(principal / tenureMonths);
  }

  const monthlyRate = safeRate / 12 / 100;
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const denominator = factor - 1;

  if (denominator === 0 || !Number.isFinite(factor)) {
    return roundMoney(principal / tenureMonths);
  }

  const emi = (principal * monthlyRate * factor) / denominator;
  return roundMoney(emi);
}

/**
 * Calculates total EMI summary metrics consistent with the reducing-balance schedule.
 */
export function calculateEMISummary(
  principal: number,
  annualInterestRate: number,
  tenureMonths: number
): {
  monthlyEmi: number;
  totalInterest: number;
  totalPayment: number;
  principalPercentage: number;
  interestPercentage: number;
} {
  if (principal <= 0 || tenureMonths <= 0) {
    return {
      monthlyEmi: 0,
      totalInterest: 0,
      totalPayment: 0,
      principalPercentage: 0,
      interestPercentage: 0,
    };
  }

  const monthlyEmi = calculateMonthlyEMI(principal, annualInterestRate, tenureMonths);
  const safeRate = Number.isFinite(annualInterestRate) && annualInterestRate > 0 ? annualInterestRate : 0;

  if (safeRate === 0) {
    const totalPayment = roundMoney(principal);
    return {
      monthlyEmi,
      totalInterest: 0,
      totalPayment,
      principalPercentage: 100,
      interestPercentage: 0,
    };
  }

  // Simulate schedule totals so summary matches the exact amortization schedule including final-installment rounding adjustment
  const monthlyRate = safeRate / 12 / 100;
  let balance = roundMoney(principal);
  let totalInterest = 0;
  let totalPayment = 0;

  for (let i = 1; i <= tenureMonths; i++) {
    const interest = roundMoney(balance * monthlyRate);
    let principalComponent: number;
    let installmentAmount: number;

    if (i === tenureMonths) {
      principalComponent = roundMoney(balance);
      installmentAmount = roundMoney(principalComponent + interest);
    } else {
      principalComponent = roundMoney(monthlyEmi - interest);
      if (principalComponent >= balance) {
        principalComponent = roundMoney(balance);
        installmentAmount = roundMoney(principalComponent + interest);
      } else {
        installmentAmount = monthlyEmi;
      }
    }

    balance = roundMoney(Math.max(0, balance - principalComponent));
    totalInterest = roundMoney(totalInterest + interest);
    totalPayment = roundMoney(totalPayment + installmentAmount);
  }

  const principalPercentage = totalPayment > 0 ? roundMoney((principal / totalPayment) * 100) : 0;
  const interestPercentage = totalPayment > 0 ? roundMoney(100 - principalPercentage) : 0;

  return {
    monthlyEmi,
    totalInterest,
    totalPayment,
    principalPercentage,
    interestPercentage,
  };
}
