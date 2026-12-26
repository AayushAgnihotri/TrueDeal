import {
  BreakdownItem,
  EducationRoiInput,
  EducationRoiMetrics,
  EngineResult,
} from './types';
import { round2, safeDivide } from './validate';

/**
 * Computes total education investment (direct + foregone income), cumulative earnings gain, ROI %, and payback period.
 */
export function evaluateEducationRoi(
  input: EducationRoiInput,
): EngineResult<EducationRoiMetrics> {
  const warnings: string[] = [];
  const programMonths = Math.max(0, round2(input.programMonths));
  const evalYears = Math.max(1, round2(input.evaluationYears));
  const evalMonths = Math.round(evalYears * 12);

  const directCost = round2(
    Math.max(0, input.tuitionAndFees) + Math.max(0, input.booksAndSupplies),
  );
  const opportunityCost = round2(
    Math.max(0, input.foregoneMonthlyIncome) * programMonths,
  );
  const totalInvestment = round2(directCost + opportunityCost);

  const baseMonthlyGain = Math.max(0, input.expectedMonthlySalaryIncrease);
  const raiseFactor = 1 + input.annualRaisePct / 100;

  let grossEarningsGain = 0;
  let cumulative = 0;
  let paybackMonths: number | null = null;

  for (let m = 1; m <= evalMonths; m++) {
    const yearIdx = Math.floor((m - 1) / 12);
    const monthlyGain = baseMonthlyGain * Math.pow(raiseFactor, yearIdx);
    grossEarningsGain += monthlyGain;
    cumulative += monthlyGain;
    if (
      paybackMonths === null &&
      totalInvestment > 0 &&
      cumulative >= totalInvestment
    ) {
      paybackMonths = m;
    }
  }
  grossEarningsGain = round2(grossEarningsGain);

  if (totalInvestment === 0) {
    paybackMonths = 0;
  } else if (paybackMonths === null && baseMonthlyGain > 0) {
    // Estimate payback beyond the evaluation window using base monthly gain
    paybackMonths = round2(totalInvestment / baseMonthlyGain);
    warnings.push(
      `Payback (${paybackMonths} mo) exceeds your ${evalYears}-year evaluation window.`,
    );
  } else if (baseMonthlyGain === 0 && totalInvestment > 0) {
    warnings.push('Expected monthly salary increase is 0; investment does not pay back.');
  }

  const netRoiAmount = round2(grossEarningsGain - totalInvestment);
  const roiPercent =
    totalInvestment > 0
      ? safeDivide(
          netRoiAmount * 100,
          totalInvestment,
          warnings,
          'Zero investment',
        )
      : null;

  const headlineMessage =
    netRoiAmount >= 0
      ? paybackMonths !== null
        ? `Positive ROI (${roiPercent !== null ? `${roiPercent}%` : '—'}) — pays back in ${paybackMonths} mo after graduation`
        : `Net gain of ${netRoiAmount.toFixed(0)} over ${evalYears} years`
      : `Negative ROI — falls short by ${Math.abs(netRoiAmount).toFixed(0)} over ${evalYears} years`;

  const breakdown: BreakdownItem[] = [
    { label: 'Tuition & fees', amount: round2(Math.max(0, input.tuitionAndFees)) },
    { label: 'Books & supplies', amount: round2(Math.max(0, input.booksAndSupplies)) },
    { label: `Foregone income (${programMonths} mo)`, amount: opportunityCost },
    {
      label: `Projected salary gain (${evalYears} yr)`,
      amount: grossEarningsGain,
      isDeduction: true,
    },
  ];

  return {
    value: {
      directCost,
      opportunityCost,
      totalInvestment,
      grossEarningsGain,
      netRoiAmount,
      roiPercent,
      paybackMonths,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}
