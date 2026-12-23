import {
  BreakdownItem,
  EngineResult,
  SubscriptionCompareStatus,
  SubscriptionPlanCompareInput,
  SubscriptionPlanCompareMetrics,
  SubscriptionTcoInput,
  SubscriptionTcoMetrics,
} from './types';
import {
  round2,
  safeDivide,
  subscriptionCompareSchema,
  subscriptionTcoSchema,
} from './validate';

export function calculateSubscriptionTco(
  rawInput: SubscriptionTcoInput,
): EngineResult<SubscriptionTcoMetrics> {
  const input = subscriptionTcoSchema.parse(rawInput);
  const warnings: string[] = [];

  const monthlyPrices: number[] = [];
  let rawTotal = 0;

  for (let m = 0; m < input.durationMonths; m += 1) {
    const yearIndex = Math.floor(m / 12);
    const priceM =
      input.monthlyPrice * Math.pow(1 + input.annualIncreasePct / 100, yearIndex);
    const roundedM = round2(priceM);
    monthlyPrices.push(roundedM);
    rawTotal += priceM;
  }

  const totalCost = round2(rawTotal);
  const averagePerMonth = safeDivide(
    totalCost,
    input.durationMonths,
    warnings,
    'Duration must be at least 1 month.',
  );

  const scheduledUses = input.usesPerMonth * input.durationMonths;
  const costPerUse = safeDivide(
    totalCost,
    scheduledUses,
    warnings,
    'Uses per month must be greater than zero for cost per use.',
  );

  let wastedSpend = 0;
  let effectiveCostPerUse: number | null = null;

  if (input.monthsActuallyUsed !== undefined) {
    let actualMonths = input.monthsActuallyUsed;
    if (actualMonths > input.durationMonths) {
      warnings.push(
        'Months actually used exceeded duration; clamped to duration.',
      );
      actualMonths = input.durationMonths;
    }

    let rawWasted = 0;
    for (let m = actualMonths; m < input.durationMonths; m += 1) {
      rawWasted += monthlyPrices[m];
    }
    wastedSpend = round2(rawWasted);

    const actualUses = input.usesPerMonth * actualMonths;
    effectiveCostPerUse = safeDivide(
      totalCost,
      actualUses,
      warnings,
      'Actual months used and uses per month must be greater than zero for effective cost per use.',
    );
  }

  const breakdown: BreakdownItem[] = [
    { label: 'Base monthly price', amount: round2(input.monthlyPrice) },
    {
      label: `Total over ${input.durationMonths} months`,
      amount: totalCost,
    },
  ];
  if (wastedSpend > 0) {
    breakdown.push({
      label: 'Unused months spend',
      amount: wastedSpend,
    });
  }

  return {
    value: {
      totalCost,
      averagePerMonth,
      costPerUse,
      effectiveCostPerUse,
      wastedSpend,
      monthlyPrices,
    },
    breakdown,
    warnings,
  };
}

export function compareSubscriptionPlans(
  rawInput: SubscriptionPlanCompareInput,
): EngineResult<SubscriptionPlanCompareMetrics> {
  const input = subscriptionCompareSchema.parse(rawInput);
  const warnings: string[] = [];

  const monthlyPlanTotal = round2(input.monthlyPrice * input.months);
  const annualCycles = Math.ceil(input.months / 12);
  const annualPlanTotal = round2(input.annualPrice * annualCycles);
  const savingWithAnnual = round2(monthlyPlanTotal - annualPlanTotal);

  const breakEvenMonths = safeDivide(
    input.annualPrice,
    input.monthlyPrice,
    warnings,
    'Monthly price must be greater than zero to compute break-even months.',
  );

  let status: SubscriptionCompareStatus = 'equal';
  let message = 'Monthly and annual plans cost the same for this period.';
  if (savingWithAnnual > 0) {
    status = 'annual_cheaper';
    message = breakEvenMonths
      ? `Annual is cheaper only if you keep it at least ${breakEvenMonths} months.`
      : 'Annual plan is cheaper for this period.';
  } else if (savingWithAnnual < 0) {
    status = 'monthly_cheaper';
    message = 'Monthly plan costs less for this duration.';
  }

  const breakdown: BreakdownItem[] = [
    {
      label: `Monthly plan (${input.months} mo)`,
      amount: monthlyPlanTotal,
    },
    {
      label: `Annual plan (${annualCycles} yr)`,
      amount: annualPlanTotal,
    },
    {
      label: 'Annual savings',
      amount: savingWithAnnual,
    },
  ];

  return {
    value: {
      monthlyPlanTotal,
      annualPlanTotal,
      savingWithAnnual,
      breakEvenMonths,
      status,
      message,
    },
    breakdown,
    warnings,
  };
}
