import { z } from 'zod';
import { BreakdownItem, EngineResult } from './types';
import { MAX_MONEY, round2, safeDivide } from './validate';

export interface CarTcoInput {
  purchasePrice: number;
  annualFuelCost: number;
  annualInsurance: number;
  annualMaintenance: number;
  annualTaxRegistration: number;
  ownershipYears: number;
  resaleValue: number;
  annualDistance?: number;
  downPaymentPct?: number;
  loanAprPct?: number;
  loanYears?: number;
  annualCostInflationPct?: number;
}

export interface CarTcoMetrics {
  totalCost: number;
  months: number;
  perMonth: number | null;
  perDay: number | null;
  perDistanceUnit: number | null;
  loanInterestTotal: number;
  upfrontCost: number;
  runningPerMonth: number;
  resaleValue: number;
}

const nonNeg = z.number().finite().min(0).max(MAX_MONEY);

export const carTcoSchema = z.object({
  purchasePrice: nonNeg,
  annualFuelCost: nonNeg,
  annualInsurance: nonNeg,
  annualMaintenance: nonNeg,
  annualTaxRegistration: nonNeg,
  ownershipYears: z.number().finite().min(0.25).max(30),
  resaleValue: nonNeg,
  annualDistance: z.number().finite().min(0).max(500000).optional(),
  downPaymentPct: z.number().finite().min(0).max(100).optional(),
  loanAprPct: z.number().finite().min(0).max(40).optional(),
  loanYears: z.number().finite().min(1).max(15).optional(),
  annualCostInflationPct: z.number().finite().min(-10).max(30).optional(),
});

function computeLoanInterest(
  principal: number,
  aprPct: number,
  loanYears: number,
): number {
  const n = Math.round(loanYears * 12);
  if (principal <= 0 || aprPct <= 0 || n <= 0) return 0;
  const r = aprPct / 100 / 12;
  const factor = Math.pow(1 + r, n);
  const monthlyPayment = (principal * r * factor) / (factor - 1);
  return Math.max(0, monthlyPayment * n - principal);
}

export function calculateCarTco(
  rawInput: CarTcoInput,
): EngineResult<CarTcoMetrics> {
  const input = carTcoSchema.parse(rawInput);
  const warnings: string[] = [];

  if (input.resaleValue > input.purchasePrice) {
    warnings.push('Resale value exceeds purchase price; verify estimate.');
  }

  const downPct = input.downPaymentPct ?? 100;
  const aprPct = input.loanAprPct ?? 0;
  const loanYears = input.loanYears ?? 5;
  const inflationPct = input.annualCostInflationPct ?? 0;

  const downPayment = input.purchasePrice * (downPct / 100);
  const financedPrincipal = Math.max(0, input.purchasePrice - downPayment);
  const loanInterestTotal = round2(
    computeLoanInterest(financedPrincipal, aprPct, loanYears),
  );

  const months = round2(input.ownershipYears * 12);
  const days = round2(input.ownershipYears * 365);

  // Sum annual running costs with optional inflation
  const wholeYears = Math.floor(input.ownershipYears);
  const fracYear = input.ownershipYears - wholeYears;
  let inflationMultiplier = 0;
  for (let y = 0; y < wholeYears; y += 1) {
    inflationMultiplier += Math.pow(1 + inflationPct / 100, y);
  }
  if (fracYear > 0) {
    inflationMultiplier +=
      fracYear * Math.pow(1 + inflationPct / 100, wholeYears);
  }

  const fuelTotal = round2(input.annualFuelCost * inflationMultiplier);
  const insuranceTotal = round2(input.annualInsurance * inflationMultiplier);
  const maintenanceTotal = round2(
    input.annualMaintenance * inflationMultiplier,
  );
  const taxTotal = round2(input.annualTaxRegistration * inflationMultiplier);

  const totalCost = round2(
    input.purchasePrice +
      loanInterestTotal +
      fuelTotal +
      insuranceTotal +
      maintenanceTotal +
      taxTotal -
      input.resaleValue,
  );

  const perMonth = safeDivide(
    totalCost,
    months,
    warnings,
    'Ownership months must be greater than zero.',
  );
  const perDay = safeDivide(
    totalCost,
    days,
    warnings,
    'Ownership days must be greater than zero.',
  );

  let perDistanceUnit: number | null = null;
  if (input.annualDistance !== undefined) {
    perDistanceUnit = safeDivide(
      totalCost,
      input.annualDistance * input.ownershipYears,
      warnings,
      'Annual distance must be greater than zero for per-km/mile cost.',
    );
  }

  const runningPerMonth = round2(
    (fuelTotal + insuranceTotal + maintenanceTotal + taxTotal) / months,
  );

  const breakdown: BreakdownItem[] = [
    { label: 'Purchase price', amount: round2(input.purchasePrice) },
    ...(loanInterestTotal > 0
      ? [{ label: 'Loan interest', amount: loanInterestTotal }]
      : []),
    { label: 'Fuel / charging', amount: fuelTotal },
    { label: 'Insurance', amount: insuranceTotal },
    { label: 'Maintenance & tires', amount: maintenanceTotal },
    { label: 'Registration & taxes', amount: taxTotal },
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
      perMonth,
      perDay,
      perDistanceUnit,
      loanInterestTotal,
      upfrontCost: round2(input.purchasePrice),
      runningPerMonth,
      resaleValue: round2(input.resaleValue),
    },
    breakdown,
    warnings,
  };
}
