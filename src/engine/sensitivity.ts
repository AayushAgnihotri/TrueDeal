import {
  BreakdownItem,
  CostTimeThresholdMetrics,
  CumulativePoint,
  EngineResult,
  JobThresholdStatus,
} from './types';
import { round2 } from './validate';

export function buildCumulativeCostSeries(
  upfrontCost: number,
  runningPerMonth: number,
  months: number,
  resaleAtEnd = 0,
): CumulativePoint[] {
  const safeMonths = Math.max(0, Math.round(months));
  const series: CumulativePoint[] = [];

  for (let m = 0; m <= safeMonths; m += 1) {
    const raw =
      upfrontCost + runningPerMonth * m - (m === safeMonths ? resaleAtEnd : 0);
    series.push({
      month: m,
      cost: round2(raw),
    });
  }

  return series;
}

export function compareCostTimeThreshold(
  moneyCostA: number,
  hoursA: number,
  moneyCostB: number,
  hoursB: number,
  valueOfTimePerHour = 0,
): EngineResult<CostTimeThresholdMetrics> {
  const warnings: string[] = [];
  const safeRate =
    Number.isFinite(valueOfTimePerHour) && valueOfTimePerHour >= 0
      ? valueOfTimePerHour
      : 0;

  const combinedCostA = round2(moneyCostA + safeRate * hoursA);
  const combinedCostB = round2(moneyCostB + safeRate * hoursB);

  let winner: 'a' | 'b' | 'tie' = 'tie';
  if (combinedCostA < combinedCostB) {
    winner = 'a';
  } else if (combinedCostB < combinedCostA) {
    winner = 'b';
  }

  const hoursDiff = hoursA - hoursB;
  const moneyDiff = moneyCostB - moneyCostA;

  let thresholdStatus: JobThresholdStatus = 'equal';
  let valueOfTimeThreshold: number | null = null;
  let message = 'Both options have equal money and time cost.';

  if (hoursDiff === 0) {
    if (moneyCostA < moneyCostB) {
      thresholdStatus = 'a_dominates';
      message = 'Option A costs less for the same time commitment.';
    } else if (moneyCostB < moneyCostA) {
      thresholdStatus = 'b_dominates';
      message = 'Option B costs less for the same time commitment.';
    }
  } else if (moneyDiff * hoursDiff > 0) {
    thresholdStatus = 'threshold';
    valueOfTimeThreshold = round2(moneyDiff / hoursDiff);
    const fasterOption = hoursDiff > 0 ? 'Option B' : 'Option A';
    message = `If your time is worth more than ${valueOfTimeThreshold} per hour, ${fasterOption} is the better deal.`;
  } else if (moneyCostA <= moneyCostB && hoursA <= hoursB) {
    thresholdStatus = 'a_dominates';
    message = 'Option A costs less money and takes less or equal time.';
  } else {
    thresholdStatus = 'b_dominates';
    message = 'Option B costs less money and takes less or equal time.';
  }

  const breakdown: BreakdownItem[] = [
    { label: 'Option A combined cost', amount: combinedCostA },
    { label: 'Option B combined cost', amount: combinedCostB },
  ];

  return {
    value: {
      combinedCostA,
      combinedCostB,
      winner,
      thresholdStatus,
      valueOfTimeThreshold,
      message,
    },
    breakdown,
    warnings,
  };
}
