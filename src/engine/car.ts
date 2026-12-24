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
}

export interface CarTcoMetrics {
  totalCost: number;
  months: number;
  perMonth: number | null;
  perDay: number | null;
  perDistanceUnit: number | null;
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
});

export function calculateCarTco(
  rawInput: CarTcoInput,
): EngineResult<CarTcoMetrics> {
  const input = carTcoSchema.parse(rawInput);
  const warnings: string[] = [];

  if (input.resaleValue > input.purchasePrice) {
    warnings.push('Resale value exceeds purchase price; verify estimate.');
  }

  const months = round2(input.ownershipYears * 12);
  const days = round2(input.ownershipYears * 365);

  const fuelTotal = round2(input.annualFuelCost * input.ownershipYears);
  const insuranceTotal = round2(input.annualInsurance * input.ownershipYears);
  const maintenanceTotal = round2(input.annualMaintenance * input.ownershipYears);
  const taxTotal = round2(input.annualTaxRegistration * input.ownershipYears);

  const totalCost = round2(
    input.purchasePrice +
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
    (input.annualFuelCost +
      input.annualInsurance +
      input.annualMaintenance +
      input.annualTaxRegistration) /
      12,
  );

  const breakdown: BreakdownItem[] = [
    { label: 'Purchase price', amount: round2(input.purchasePrice) },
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
      upfrontCost: round2(input.purchasePrice),
      runningPerMonth,
      resaleValue: round2(input.resaleValue),
    },
    breakdown,
    warnings,
  };
}
