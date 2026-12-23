import { z } from 'zod';

export const MAX_MONEY = 1e12;

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function safeDivide(
  numerator: number,
  denominator: number,
  warnings: string[],
  warningMessage: string,
): number | null {
  if (!Number.isFinite(denominator) || denominator <= 0) {
    warnings.push(warningMessage);
    return null;
  }
  return round2(numerator / denominator);
}

const nonNegativeMoney = z
  .number()
  .finite()
  .min(0, 'Amount cannot be negative')
  .max(MAX_MONEY, 'Amount exceeds supported maximum');

const ownershipYearsSchema = z
  .number()
  .finite()
  .min(0.25, 'Ownership must be at least 0.25 years')
  .max(30, 'Ownership cannot exceed 30 years');

const hoursPerDaySchema = z
  .number()
  .finite()
  .min(0, 'Hours cannot be negative')
  .max(24, 'Hours per day cannot exceed 24');

export const deviceTcoSchema = z.object({
  purchasePrice: nonNegativeMoney,
  accessories: nonNegativeMoney,
  setupOneTime: nonNegativeMoney,
  extendedWarranty: nonNegativeMoney,
  monthlyRecurring: nonNegativeMoney,
  expectedRepairs: nonNegativeMoney,
  ownershipYears: ownershipYearsSchema,
  resaleValue: nonNegativeMoney,
  hoursPerDay: hoursPerDaySchema.optional(),
  usesPerYear: z.number().finite().min(0).max(100000).optional(),
});

export const applianceTcoSchema = z.object({
  purchasePrice: nonNegativeMoney,
  installation: nonNegativeMoney,
  powerWatts: z.number().finite().min(0).max(100000),
  hoursPerDay: hoursPerDaySchema,
  daysPerYear: z.number().finite().min(1).max(366),
  tariffPerKWh: nonNegativeMoney,
  annualMaintenance: nonNegativeMoney,
  expectedRepairs: nonNegativeMoney,
  ownershipYears: ownershipYearsSchema,
  resaleValue: nonNegativeMoney,
  ratedKWhPerYear: z.number().finite().min(0).max(1000000).optional(),
});

export const subscriptionTcoSchema = z.object({
  monthlyPrice: nonNegativeMoney,
  durationMonths: z.number().finite().int().min(1).max(600),
  annualIncreasePct: z.number().finite().min(-50).max(100),
  usesPerMonth: z.number().finite().min(0).max(10000),
  monthsActuallyUsed: z.number().finite().int().min(0).max(600).optional(),
});

export const subscriptionCompareSchema = z.object({
  monthlyPrice: nonNegativeMoney,
  annualPrice: nonNegativeMoney,
  months: z.number().finite().int().min(1).max(600),
});

export const jobOfferSchema = z
  .object({
    monthlySalary: nonNegativeMoney,
    monthlyBenefitsValue: nonNegativeMoney,
    commuteCostPerMonth: nonNegativeMoney,
    workHoursPerDay: hoursPerDaySchema,
    commuteHoursPerDay: hoursPerDaySchema,
    workDaysPerMonth: z.number().finite().min(0).max(31),
    otherMonthlyCosts: nonNegativeMoney,
  })
  .refine(
    (data) => data.workHoursPerDay + data.commuteHoursPerDay <= 24,
    'Work + commute hours per day cannot exceed 24',
  );
