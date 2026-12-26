import {
  BreakdownItem,
  EngineResult,
  RepairVsReplaceInput,
  RepairVsReplaceMetrics,
} from './types';
import { round2, safeDivide } from './validate';

/**
 * Compares repairing an existing item versus replacing it over a shared evaluation horizon.
 */
export function evaluateRepairVsReplace(
  input: RepairVsReplaceInput,
): EngineResult<RepairVsReplaceMetrics> {
  const warnings: string[] = [];
  const horizon = Math.max(1, round2(input.horizonMonths));
  const remainingRepairMonths = Math.max(
    1,
    round2(input.expectedRemainingMonthsAfterRepair),
  );
  const newLifespan = Math.max(1, round2(input.newItemLifespanMonths));

  const repairUpfront = Math.max(0, input.repairCost);
  const repairMonthly = Math.max(0, input.monthlyUpkeepCurrent);
  const repairRunCost = round2(repairMonthly * horizon);

  // If the repaired item is expected to fail before the horizon ends, include prorated replacement gap.
  const gapMonths = Math.max(0, horizon - remainingRepairMonths);
  const newNetDepreciation = Math.max(
    0,
    input.newItemPrice - input.newItemResaleAtEnd,
  );
  const gapReplacementCost =
    gapMonths > 0 ? round2((newNetDepreciation / newLifespan) * gapMonths) : 0;

  if (gapMonths > 0) {
    warnings.push(
      `Repaired item lifespan (${remainingRepairMonths} mo) is shorter than your ${horizon} mo horizon; prorated gap included.`,
    );
  }

  const repairTotalCost = round2(
    repairUpfront + repairRunCost + gapReplacementCost,
  );

  // Replace option: pay new price minus immediate resale of current item, plus new upkeep,
  // minus residual value at end of horizon (prorated remaining life + salvage).
  const replaceNetUpfront = round2(
    Math.max(0, input.newItemPrice) - Math.max(0, input.currentItemResaleNow),
  );
  const replaceRunCost = round2(
    Math.max(0, input.newItemMonthlyUpkeep) * horizon,
  );
  const remainingLifeRatio = Math.max(0, (newLifespan - horizon) / newLifespan);
  const unusedValueCredit = round2(
    newNetDepreciation * remainingLifeRatio +
      Math.max(0, input.newItemResaleAtEnd) * Math.min(1, horizon / newLifespan),
  );

  const replaceTotalCost = round2(
    replaceNetUpfront + replaceRunCost - unusedValueCredit,
  );

  const repairMonthlyCost = safeDivide(
    repairTotalCost,
    horizon,
    warnings,
    'Invalid horizon',
  );
  const replaceMonthlyCost = safeDivide(
    replaceTotalCost,
    horizon,
    warnings,
    'Invalid horizon',
  );

  const diff = round2(Math.abs(repairTotalCost - replaceTotalCost));
  const winner: RepairVsReplaceMetrics['winner'] =
    diff < 0.01
      ? 'tie'
      : repairTotalCost < replaceTotalCost
        ? 'repair'
        : 'replace';

  // Monthly savings of replace vs repair (excluding upfront): if positive, calculate months to recover net upfront delta.
  const monthlyUpkeepDiff =
    repairMonthly - Math.max(0, input.newItemMonthlyUpkeep);
  const netUpfrontDelta = replaceNetUpfront - repairUpfront;
  let breakEvenMonths: number | null = null;
  if (monthlyUpkeepDiff > 0 && netUpfrontDelta > 0) {
    breakEvenMonths = round2(netUpfrontDelta / monthlyUpkeepDiff);
  }

  const headlineMessage =
    winner === 'tie'
      ? 'Repair and Replace cost virtually the same over this horizon'
      : winner === 'repair'
        ? `Repair saves ${diff.toFixed(0)} over ${horizon} months`
        : `Replace saves ${diff.toFixed(0)} over ${horizon} months`;

  const breakdown: BreakdownItem[] = [
    { label: 'Repair — Upfront repair bill', amount: round2(repairUpfront) },
    { label: `Repair — Upkeep (${horizon} mo)`, amount: repairRunCost },
    ...(gapReplacementCost > 0
      ? [
          {
            label: `Repair — Prorated replacement gap (${gapMonths} mo)`,
            amount: gapReplacementCost,
          },
        ]
      : []),
    { label: 'Replace — New item price', amount: round2(input.newItemPrice) },
    {
      label: 'Replace — Current item resale credit',
      amount: round2(input.currentItemResaleNow),
      isDeduction: true,
    },
    { label: `Replace — Upkeep (${horizon} mo)`, amount: replaceRunCost },
    {
      label: 'Replace — Remaining life & salvage credit',
      amount: unusedValueCredit,
      isDeduction: true,
    },
  ];

  return {
    value: {
      repairTotalCost,
      replaceTotalCost,
      repairMonthlyCost,
      replaceMonthlyCost,
      winner,
      savings: diff,
      breakEvenMonths,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}
