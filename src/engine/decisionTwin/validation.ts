import { z } from 'zod';
import { MAX_MONEY } from '../validate';

const optionalMoney = z
  .number()
  .finite()
  .min(0, 'Amount cannot be negative')
  .max(MAX_MONEY, 'Amount exceeds supported maximum')
  .optional();

const optionalPct = z.number().finite().min(-50).max(100).optional();

export const lifeEventTypeSchema = z.enum([
  'salary_change',
  'job_change',
  'temporary_income_loss',
  'relocation',
  'rent_increase',
  'property_purchase',
  'vehicle_purchase',
  'loan_repayment',
  'education_expense',
  'major_purchase',
  'recurring_expense_change',
  'custom',
]);

export const lifeEventSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Event name is required').max(80),
  type: lifeEventTypeSchema,
  startMonth: z.number().finite().int().min(1).max(120),
  amount: z.number().finite().min(0).max(MAX_MONEY),
  frequency: z.enum(['once', 'monthly', 'annual']),
  durationMonths: z.number().finite().int().min(1).max(120).optional(),
  annualGrowthPct: optionalPct,
  direction: z.enum(['inflow', 'outflow', 'asset_purchase']),
  description: z.string().max(400).optional(),
});

export const twinBaselineSchema = z.object({
  monthlyIncome: optionalMoney,
  monthlyFixedExpenses: optionalMoney,
  monthlyVariableExpenses: optionalMoney,
  currentSavings: optionalMoney,
  existingDebt: optionalMoney,
  monthlyDebtRepayment: optionalMoney,
  annualDebtAprPct: z.number().finite().min(0).max(100).optional(),
  expectedIncomeGrowthPct: optionalPct,
  expectedExpenseGrowthPct: optionalPct,
});

export const twinStressConfigSchema = z.object({
  enabled: z.boolean(),
  incomeDropPct: z.number().finite().min(0).max(95),
  expenseSurgePct: z.number().finite().min(0).max(200),
  unexpectedOneTimeExpense: z.number().finite().min(0).max(MAX_MONEY),
  unexpectedExpenseMonth: z.number().finite().int().min(1).max(120),
  interestRateIncreasePct: z.number().finite().min(0).max(50),
  temporaryIncomeLossMonths: z.number().finite().int().min(0).max(36),
  temporaryLossStartMonth: z.number().finite().int().min(1).max(120),
});

export const twinAlternativeInputSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  initialCost: optionalMoney,
  recurringMonthlyCost: optionalMoney,
  expectedMonthlyBenefit: optionalMoney,
  isAssetPurchase: z.boolean().optional(),
});

export const twinSimulationSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.number().int().min(1),
  title: z.string().min(1).max(120),
  studioWorkspaceId: z.string().optional(),
  baselineSyncedAt: z.string().optional(),
  horizonYears: z.union([
    z.literal(1),
    z.literal(3),
    z.literal(5),
    z.literal(10),
  ]),
  granularity: z.enum(['monthly', 'annual']),
  baseline: twinBaselineSchema,
  alternatives: z.array(twinAlternativeInputSchema).min(1).max(5),
  events: z.array(lifeEventSchema).max(50),
  stress: twinStressConfigSchema,
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
