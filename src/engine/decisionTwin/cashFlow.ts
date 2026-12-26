import { round2 } from '../validate';

export interface DebtStepResult {
  paymentMade: number;
  remainingDebt: number;
}

/**
 * Advances an existing debt balance by 1 month with optional annual APR.
 */
export function stepDebtMonth(
  currentDebt: number,
  monthlyPayment: number,
  annualAprPct = 0,
): DebtStepResult {
  if (currentDebt <= 0) {
    return { paymentMade: 0, remainingDebt: 0 };
  }
  const monthlyRate = Math.max(0, annualAprPct) / 100 / 12;
  const withInterest = currentDebt * (1 + monthlyRate);
  const paymentMade = round2(Math.min(withInterest, Math.max(0, monthlyPayment)));
  const remainingDebt = round2(Math.max(0, withInterest - paymentMade));
  return { paymentMade, remainingDebt };
}
