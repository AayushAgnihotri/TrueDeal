import { round2 } from './validate';

export interface ScenarioRange {
  best: number;
  expected: number;
  worst: number;
  spread: number;
}

export interface SensitivityRankItem {
  key: string;
  label: string;
  lowOutcome: number;
  highOutcome: number;
  impactRange: number;
}

export type RobustnessLevel = 'Robust' | 'Moderate' | 'Fragile';

export interface RobustnessResult {
  score: number;
  level: RobustnessLevel;
  summary: string;
}

export interface CostOfWaitingInput {
  upfrontCost: number;
  monthlySavingsIfActNow: number;
  delayMonths: number;
  expectedPriceChangePct: number;
  annualReturnPct: number;
}

export interface CostOfWaitingResult {
  missedSavings: number;
  priceChangeImpact: number;
  investmentEarnedWhileWaiting: number;
  netCostOfWaiting: number;
  verdict: string;
}

export function evaluateCostScenarios<T extends Record<string, number>>(
  baseInputs: T,
  evaluateTotal: (inputs: T) => number,
): ScenarioRange {
  const expected = round2(evaluateTotal(baseInputs));

  const optimisticInputs = { ...baseInputs };
  const pessimisticInputs = { ...baseInputs };

  const runningKeys = [
    'monthlyRecurring',
    'expectedRepairs',
    'annualMaintenance',
    'annualFuelCost',
    'annualInsurance',
    'annualTaxRegistration',
    'annualIncreasePct',
    'monthlyRent',
  ];
  for (const key of runningKeys) {
    if (key in baseInputs && typeof baseInputs[key] === 'number') {
      (optimisticInputs as Record<string, number>)[key] = round2(
        baseInputs[key] * 0.8,
      );
      (pessimisticInputs as Record<string, number>)[key] = round2(
        baseInputs[key] * 1.25,
      );
    }
  }

  if ('resaleValue' in baseInputs && typeof baseInputs.resaleValue === 'number') {
    (optimisticInputs as Record<string, number>).resaleValue = round2(
      baseInputs.resaleValue * 1.15,
    );
    (pessimisticInputs as Record<string, number>).resaleValue = round2(
      baseInputs.resaleValue * 0.8,
    );
  }

  const rawBest = round2(evaluateTotal(optimisticInputs));
  const rawWorst = round2(evaluateTotal(pessimisticInputs));

  const best = Math.min(rawBest, expected, rawWorst);
  const worst = Math.max(rawBest, expected, rawWorst);

  return {
    best,
    expected,
    worst,
    spread: round2(worst - best),
  };
}

export function rankInputSensitivity<T extends Record<string, number>>(
  baseInputs: T,
  fields: { key: string; label: string; min: number; max: number }[],
  evaluateTotal: (inputs: T) => number,
): SensitivityRankItem[] {
  const results: SensitivityRankItem[] = [];

  for (const field of fields) {
    const val = baseInputs[field.key];
    if (typeof val !== 'number' || !Number.isFinite(val) || val === 0) {
      continue;
    }
    const lowVal = Math.max(field.min, val * 0.9);
    const highVal = Math.min(field.max, val * 1.1);

    const lowOutcome = round2(
      evaluateTotal({ ...baseInputs, [field.key]: lowVal }),
    );
    const highOutcome = round2(
      evaluateTotal({ ...baseInputs, [field.key]: highVal }),
    );
    const impactRange = round2(Math.abs(highOutcome - lowOutcome));

    if (impactRange > 0) {
      results.push({
        key: field.key,
        label: field.label,
        lowOutcome,
        highOutcome,
        impactRange,
      });
    }
  }

  return results.sort((a, b) => b.impactRange - a.impactRange);
}

export function analyzeDecisionRobustness(
  winnerMargin: number,
  combinedCostBase: number,
): RobustnessResult {
  const safeMargin = Math.max(0, Number.isFinite(winnerMargin) ? winnerMargin : 0);
  const safeBase = Math.max(1, Number.isFinite(combinedCostBase) ? combinedCostBase : 1);
  const ratio = safeMargin / safeBase;
  const score = Math.min(100, Math.max(0, Math.round(ratio * 400)));

  if (score >= 65) {
    return {
      score,
      level: 'Robust',
      summary: 'Winner holds comfortably even under ±15% cost swings.',
    };
  }
  if (score >= 30) {
    return {
      score,
      level: 'Moderate',
      summary: 'Winner leads, though large assumption shifts could narrow the gap.',
    };
  }
  return {
    score,
    level: 'Fragile',
    summary: 'Very close call — small changes in upkeep or resale can flip the winner.',
  };
}

export function calculateCostOfWaiting(
  rawInput: CostOfWaitingInput,
): CostOfWaitingResult {
  const upfront = Math.max(0, rawInput.upfrontCost);
  const monthlySavings = rawInput.monthlySavingsIfActNow;
  const delayMonths = Math.max(0, Math.round(rawInput.delayMonths));
  const priceChangePct = rawInput.expectedPriceChangePct;
  const annualReturnPct = Math.max(0, rawInput.annualReturnPct);

  const missedSavings = round2(monthlySavings * delayMonths);
  const priceChangeImpact = round2(upfront * (priceChangePct / 100));
  const investmentEarnedWhileWaiting = round2(
    upfront * (Math.pow(1 + annualReturnPct / 100, delayMonths / 12) - 1),
  );

  const netCostOfWaiting = round2(
    missedSavings + priceChangeImpact - investmentEarnedWhileWaiting,
  );

  let verdict = 'Waiting is financially neutral.';
  if (netCostOfWaiting > 0) {
    verdict = `Delaying ${delayMonths} mo costs ~${netCostOfWaiting} net.`;
  } else if (netCostOfWaiting < 0) {
    verdict = `Waiting ${delayMonths} mo saves ~${Math.abs(netCostOfWaiting)} net.`;
  }

  return {
    missedSavings,
    priceChangeImpact,
    investmentEarnedWhileWaiting,
    netCostOfWaiting,
    verdict,
  };
}
