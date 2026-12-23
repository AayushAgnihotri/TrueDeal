import { calculateApplianceTco } from './appliance';
import { formatDurationMonths } from './format';
import { calculateDeviceTco } from './tco';
import {
  ApplianceTcoInput,
  BreakdownItem,
  BreakEvenStatus,
  DeviceTcoInput,
  EngineResult,
  ProductCompareMetrics,
  TcoMetrics,
} from './types';
import { round2 } from './validate';

function computeBreakEven(
  a: TcoMetrics,
  b: TcoMetrics,
): {
  status: BreakEvenStatus;
  months: number | null;
  message: string;
} {
  if (a.runningPerMonth === b.runningPerMonth) {
    if (a.totalCost < b.totalCost) {
      return {
        status: 'always_a',
        months: null,
        message: 'Option A stays cheaper for the entire period.',
      };
    }
    if (b.totalCost < a.totalCost) {
      return {
        status: 'always_b',
        months: null,
        message: 'Option B stays cheaper for the entire period.',
      };
    }
    return {
      status: 'equal',
      months: null,
      message: 'Both options have identical upfront and running costs.',
    };
  }

  const rawMonths =
    (b.upfrontCost - a.upfrontCost) / (a.runningPerMonth - b.runningPerMonth);

  if (!Number.isFinite(rawMonths) || rawMonths <= 0) {
    if (a.totalCost <= b.totalCost) {
      return {
        status: 'always_a',
        months: null,
        message: 'Option A stays cheaper for the entire period.',
      };
    }
    return {
      status: 'always_b',
      months: null,
      message: 'Option B stays cheaper for the entire period.',
    };
  }

  const months = round2(rawMonths);
  const cheaperLater = b.runningPerMonth < a.runningPerMonth ? 'Option B' : 'Option A';
  return {
    status: 'crosses',
    months,
    message: `${cheaperLater} becomes cheaper after ${formatDurationMonths(months)}.`,
  };
}

export function compareDeviceProducts(
  inputA: DeviceTcoInput,
  inputB: DeviceTcoInput,
): EngineResult<ProductCompareMetrics> {
  const resA = calculateDeviceTco(inputA);
  const resB = calculateDeviceTco({
    ...inputB,
    ownershipYears: inputA.ownershipYears,
  });
  return buildProductComparison(resA, resB);
}

export function compareApplianceProducts(
  inputA: ApplianceTcoInput,
  inputB: ApplianceTcoInput,
): EngineResult<ProductCompareMetrics> {
  const resA = calculateApplianceTco(inputA);
  const resB = calculateApplianceTco({
    ...inputB,
    ownershipYears: inputA.ownershipYears,
  });
  return buildProductComparison(resA, resB);
}

function buildProductComparison(
  resA: EngineResult<TcoMetrics>,
  resB: EngineResult<TcoMetrics>,
): EngineResult<ProductCompareMetrics> {
  const a = resA.value;
  const b = resB.value;
  const warnings = [...resA.warnings, ...resB.warnings];

  const differenceTotal = round2(Math.abs(a.totalCost - b.totalCost));
  const differencePerMonth =
    a.perMonth !== null && b.perMonth !== null
      ? round2(Math.abs(a.perMonth - b.perMonth))
      : null;

  let winner: 'a' | 'b' | 'tie' = 'tie';
  if (a.totalCost < b.totalCost) {
    winner = 'a';
  } else if (b.totalCost < a.totalCost) {
    winner = 'b';
  }

  const breakEven = computeBreakEven(a, b);

  const breakdown: BreakdownItem[] = [
    { label: 'Option A total cost', amount: a.totalCost },
    { label: 'Option B total cost', amount: b.totalCost },
    { label: 'Total difference', amount: differenceTotal },
  ];

  return {
    value: {
      optionA: a,
      optionB: b,
      differenceTotal,
      differencePerMonth,
      winner,
      breakEvenStatus: breakEven.status,
      breakEvenMonths: breakEven.months,
      breakEvenMessage: breakEven.message,
    },
    breakdown,
    warnings,
  };
}
