import {
  BreakdownItem,
  DeviceTcoInput,
  EngineResult,
  TcoMetrics,
} from './types';
import { deviceTcoSchema, round2, safeDivide } from './validate';

export function calculateDeviceTco(
  rawInput: DeviceTcoInput,
): EngineResult<TcoMetrics> {
  const input = deviceTcoSchema.parse(rawInput);
  const warnings: string[] = [];

  if (input.resaleValue > input.purchasePrice + input.accessories) {
    warnings.push(
      'Resale value exceeds purchase price plus accessories; verify estimate.',
    );
  }

  const months = round2(input.ownershipYears * 12);
  const days = round2(input.ownershipYears * 365);

  const upfrontCost = round2(
    input.purchasePrice +
      input.accessories +
      input.setupOneTime +
      input.extendedWarranty,
  );
  const recurringTotal = round2(input.monthlyRecurring * months);
  const totalCost = round2(
    upfrontCost + recurringTotal + input.expectedRepairs - input.resaleValue,
  );

  const perMonth = safeDivide(
    totalCost,
    months,
    warnings,
    'Ownership months must be greater than zero for monthly cost.',
  );
  const perDay = safeDivide(
    totalCost,
    days,
    warnings,
    'Ownership days must be greater than zero for daily cost.',
  );

  let perUse: number | null = null;
  if (input.usesPerYear !== undefined) {
    const totalUses = input.usesPerYear * input.ownershipYears;
    perUse = safeDivide(
      totalCost,
      totalUses,
      warnings,
      'Uses per year must be greater than zero to compute cost per use.',
    );
  }

  let perHourOfUse: number | null = null;
  if (input.hoursPerDay !== undefined) {
    const totalHours = input.hoursPerDay * days;
    perHourOfUse = safeDivide(
      totalCost,
      totalHours,
      warnings,
      'Hours per day must be greater than zero to compute cost per hour.',
    );
  }

  const breakdown: BreakdownItem[] = [
    { label: 'Purchase price', amount: round2(input.purchasePrice) },
    { label: 'Accessories', amount: round2(input.accessories) },
    { label: 'One-time setup', amount: round2(input.setupOneTime) },
    { label: 'Extended warranty', amount: round2(input.extendedWarranty) },
    { label: `Monthly recurring (${months} mo)`, amount: recurringTotal },
    { label: 'Expected repairs', amount: round2(input.expectedRepairs) },
    {
      label: 'Estimated resale at end',
      amount: round2(input.resaleValue),
      isDeduction: true,
    },
  ];

  return {
    value: {
      totalCost,
      months,
      days,
      perMonth,
      perDay,
      perUse,
      perHourOfUse,
      upfrontCost,
      runningPerMonth: round2(input.monthlyRecurring),
      resaleValue: round2(input.resaleValue),
    },
    breakdown,
    warnings,
  };
}
