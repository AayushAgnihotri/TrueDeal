import {
  BillOptimizerInput,
  BillOptimizerMetrics,
  BreakdownItem,
  EngineResult,
} from './types';
import { round2 } from './validate';

/**
 * Evaluates switching from a current recurring bill to a lower-rate plan, accounting for switching and ETF costs.
 */
export function evaluateBillOptimizer(
  input: BillOptimizerInput,
): EngineResult<BillOptimizerMetrics> {
  const warnings: string[] = [];
  const months = Math.max(1, Math.round(input.contractMonths));
  const annualIncreaseFactor = 1 + input.annualRateIncreasePct / 100;

  let currentTotal = 0;
  for (let m = 0; m < months; m++) {
    const yearIdx = Math.floor(m / 12);
    const rate =
      Math.max(0, input.currentMonthlyBill) *
      Math.pow(annualIncreaseFactor, yearIdx);
    currentTotal += rate;
  }
  currentTotal = round2(currentTotal);

  const upfrontSwitchCosts = round2(
    Math.max(0, input.switchingFee) + Math.max(0, input.earlyTerminationFee),
  );
  const newMonthly = Math.max(0, input.newMonthlyBill);
  const optimizedTotal = round2(upfrontSwitchCosts + newMonthly * months);

  const netSavings = round2(currentTotal - optimizedTotal);
  const monthlySavings = round2(Math.max(0, input.currentMonthlyBill) - newMonthly);
  const annualizedSavings = round2((netSavings / months) * 12);

  let breakEvenMonths: number | null = null;
  if (monthlySavings > 0) {
    breakEvenMonths =
      upfrontSwitchCosts === 0
        ? 0
        : round2(upfrontSwitchCosts / monthlySavings);
  } else if (upfrontSwitchCosts > 0) {
    warnings.push(
      'New monthly bill is not lower than your current bill; switching fees cannot be recovered.',
    );
  }

  const worthSwitching = netSavings > 0;
  const headlineMessage = worthSwitching
    ? breakEvenMonths !== null && breakEvenMonths > 0
      ? `Switching saves ${netSavings.toFixed(0)} over ${months} mo (breaks even in ${breakEvenMonths} mo)`
      : `Switching saves ${netSavings.toFixed(0)} immediately over ${months} mo`
    : `Keep current plan — switching costs ${Math.abs(netSavings).toFixed(0)} more over ${months} mo`;

  const breakdown: BreakdownItem[] = [
    { label: `Current plan (${months} mo)`, amount: currentTotal },
    { label: `New plan (${months} mo)`, amount: round2(newMonthly * months) },
    { label: 'Switching fee', amount: round2(Math.max(0, input.switchingFee)) },
    {
      label: 'Early termination fee',
      amount: round2(Math.max(0, input.earlyTerminationFee)),
    },
  ];

  return {
    value: {
      currentTotal,
      optimizedTotal,
      netSavings,
      monthlySavings,
      annualizedSavings,
      breakEvenMonths,
      worthSwitching,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}
