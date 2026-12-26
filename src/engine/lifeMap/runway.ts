import { round2 } from '../validate';
import {
  LifeMapMonthlyPoint,
  LifeMapRunway,
} from './types';

/**
 * Computes projected savings runway from monthly points only when baseline savings
 * and cash-flow data are complete.
 */
export function computeLifeMapRunway(
  points: LifeMapMonthlyPoint[],
  currentSavings: number | undefined,
  canProjectSavings: boolean,
): LifeMapRunway {
  if (!canProjectSavings || currentSavings === undefined || points.length === 0) {
    return {
      computable: false,
      currentSavings: currentSavings ?? null,
      averageMonthlyNetCashFlow: null,
      depletionMonth: null,
      minimumSavingsBalance: null,
      minimumSavingsMonth: null,
      recoveryMonth: null,
      summary: 'Savings runway unavailable until monthly income, expenses, and current savings are provided.',
      uncomputableReason:
        'Missing baseline income, expenses, or current savings prevents reliable runway calculation.',
    };
  }

  let totalNet = 0;
  let depletionMonth: number | null = null;
  let recoveryMonth: number | null = null;
  let minBalance = currentSavings;
  let minMonth = 0;

  for (const pt of points) {
    totalNet += pt.netCashFlow ?? 0;
    const bal = pt.savingsBalance ?? currentSavings;
    if (bal < minBalance) {
      minBalance = bal;
      minMonth = pt.month;
    }
    if (depletionMonth === null && bal < 0) {
      depletionMonth = pt.month;
    } else if (depletionMonth !== null && recoveryMonth === null && bal >= 0) {
      recoveryMonth = pt.month;
    }
  }

  const avgNet = round2(totalNet / points.length);
  const minRounded = round2(minBalance);

  const summary =
    depletionMonth !== null
      ? recoveryMonth !== null
        ? `Savings deplete in month ${depletionMonth} (min ${minRounded.toFixed(0)} at mo ${minMonth}) and recover by month ${recoveryMonth}.`
        : `Savings deplete in month ${depletionMonth} (min ${minRounded.toFixed(0)} at mo ${minMonth}) without recovering within the horizon.`
      : `Savings never deplete within ${points.length} months (minimum balance ${minRounded.toFixed(0)} at month ${minMonth}).`;

  return {
    computable: true,
    currentSavings: round2(currentSavings),
    averageMonthlyNetCashFlow: avgNet,
    depletionMonth,
    minimumSavingsBalance: minRounded,
    minimumSavingsMonth: minMonth,
    recoveryMonth,
    summary,
  };
}
