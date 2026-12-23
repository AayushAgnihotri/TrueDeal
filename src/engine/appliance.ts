import {
  ApplianceTcoInput,
  ApplianceTcoMetrics,
  BreakdownItem,
  EngineResult,
} from './types';
import { applianceTcoSchema, round2, safeDivide } from './validate';

export function calculateApplianceTco(
  rawInput: ApplianceTcoInput,
): EngineResult<ApplianceTcoMetrics> {
  const input = applianceTcoSchema.parse(rawInput);
  const warnings: string[] = [];

  if (input.resaleValue > input.purchasePrice) {
    warnings.push(
      'Resale value exceeds purchase price; verify estimate.',
    );
  }

  const months = round2(input.ownershipYears * 12);
  const days = round2(input.ownershipYears * 365);

  const kWhPerYear =
    input.ratedKWhPerYear !== undefined && input.ratedKWhPerYear > 0
      ? round2(input.ratedKWhPerYear)
      : round2((input.powerWatts * input.hoursPerDay * input.daysPerYear) / 1000);

  const energyCost = round2(
    kWhPerYear * input.tariffPerKWh * input.ownershipYears,
  );
  const maintenanceTotal = round2(
    input.annualMaintenance * input.ownershipYears,
  );
  const upfrontCost = round2(input.purchasePrice + input.installation);

  const totalCost = round2(
    upfrontCost +
      energyCost +
      maintenanceTotal +
      input.expectedRepairs -
      input.resaleValue,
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

  const totalHours = input.hoursPerDay * input.daysPerYear * input.ownershipYears;
  const perHourOfUse = safeDivide(
    totalCost,
    totalHours,
    warnings,
    'Usage hours must be greater than zero to compute cost per hour.',
  );

  const runningPerMonth = round2((energyCost + maintenanceTotal) / months);

  const breakdown: BreakdownItem[] = [
    { label: 'Purchase price', amount: round2(input.purchasePrice) },
    { label: 'Delivery & installation', amount: round2(input.installation) },
    { label: `Energy (${kWhPerYear} kWh/yr)`, amount: energyCost },
    { label: 'Annual maintenance', amount: maintenanceTotal },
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
      perUse: null,
      perHourOfUse,
      upfrontCost,
      runningPerMonth,
      resaleValue: round2(input.resaleValue),
      kWhPerYear,
      energyCost,
    },
    breakdown,
    warnings,
  };
}
