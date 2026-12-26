/**
 * Pure, deterministic illustrative calculation model for the public marketing
 * hero decision instrument. Intentionally decoupled from the core app engine.
 */

export interface DemoInstrumentInput {
  initialA: number;
  monthlyUpkeepA: number;
  initialB: number;
  monthlyUpkeepB: number;
  horizonMonths: number;
  maxMonths?: number;
}

export interface DemoMonthPoint {
  month: number;
  costA: number;
  costB: number;
  difference: number; // costA - costB
}

export interface DemoInstrumentResult {
  series: DemoMonthPoint[];
  totalA: number;
  totalB: number;
  leader: 'Option A' | 'Option B' | 'Tie';
  margin: number;
  crossoverMonth: number | null;
  exactCrossoverMonth: number | null;
  maxCost: number;
}

export const HORIZON_CHIPS = [12, 24, 36, 48, 60] as const;
export const UPKEEP_CHIPS = [1100, 1800, 2600] as const;

export interface TrueDecisionInstrumentProps {
  compact?: boolean;
}

export const DEFAULT_DEMO_CONFIG = {
  initialA: 38000,
  monthlyUpkeepA: 1800,
  initialB: 64000,
  monthlyUpkeepB: 650,
  horizonMonths: 36,
  maxMonths: 60,
} as const;

export function calculateDemoInstrument(
  input: DemoInstrumentInput,
): DemoInstrumentResult {
  const maxMonths = input.maxMonths ?? 60;
  const clampedHorizon = Math.max(0, Math.min(maxMonths, Math.round(input.horizonMonths)));

  const series: DemoMonthPoint[] = [];
  let maxCost = 1;

  for (let month = 0; month <= maxMonths; month += 1) {
    const costA = Math.round(input.initialA + input.monthlyUpkeepA * month);
    const costB = Math.round(input.initialB + input.monthlyUpkeepB * month);
    if (costA > maxCost) maxCost = costA;
    if (costB > maxCost) maxCost = costB;
    series.push({
      month,
      costA,
      costB,
      difference: costA - costB,
    });
  }

  const pointAtHorizon = series[clampedHorizon] ?? series[series.length - 1];
  const totalA = pointAtHorizon.costA;
  const totalB = pointAtHorizon.costB;
  const margin = Math.abs(totalA - totalB);
  const leader: DemoInstrumentResult['leader'] =
    totalA < totalB ? 'Option A' : totalB < totalA ? 'Option B' : 'Tie';

  const initialDiff = input.initialB - input.initialA;
  const monthlyDiff = input.monthlyUpkeepA - input.monthlyUpkeepB;

  let exactCrossoverMonth: number | null = null;
  let crossoverMonth: number | null = null;

  if (initialDiff > 0 && monthlyDiff > 0) {
    exactCrossoverMonth = Number((initialDiff / monthlyDiff).toFixed(2));
    const rounded = Math.ceil(initialDiff / monthlyDiff);
    crossoverMonth = rounded <= maxMonths ? rounded : null;
  } else if (initialDiff < 0 && monthlyDiff < 0) {
    exactCrossoverMonth = Number((initialDiff / monthlyDiff).toFixed(2));
    const rounded = Math.ceil(initialDiff / monthlyDiff);
    crossoverMonth = rounded <= maxMonths ? rounded : null;
  }

  return {
    series,
    totalA,
    totalB,
    leader,
    margin,
    crossoverMonth,
    exactCrossoverMonth,
    maxCost,
  };
}
