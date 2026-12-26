import { z } from 'zod';
import { MAX_MONEY } from '../validate';

const optionalMoney = z
  .number()
  .finite()
  .min(0, 'Amount cannot be negative')
  .max(MAX_MONEY, 'Amount exceeds supported maximum')
  .optional();

export const sharedAssumptionSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  category: z.enum([
    'income',
    'housing',
    'vehicle',
    'debt',
    'savings',
    'subscription',
    'product',
    'time',
    'custom',
  ]),
  label: z.string().min(1),
  value: z.number().finite(),
  unit: z.string().min(1),
  currency: z.string().min(3).max(3).optional(),
  frequency: z.enum(['once', 'monthly', 'annual', 'hourly']).optional(),
  source: z.string().min(1),
  sourceType: z.enum([
    'user_entered',
    'verified_observation',
    'imported',
    'calculated',
  ]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  effectiveDate: z.string().optional(),
  revision: z.number().int().min(1),
});

export const personalContextSchema = z.object({
  schemaVersion: z.number().int().min(1),
  preferredCurrency: z.string().min(3).max(3),
  monthlyIncome: optionalMoney,
  incomeFrequency: z.enum(['monthly', 'annual']),
  fixedMonthlyExpenses: optionalMoney,
  variableMonthlyExpenses: optionalMoney,
  currentSavings: optionalMoney,
  outstandingDebt: optionalMoney,
  monthlyDebtRepayment: optionalMoney,
  valueOfTimePerHour: optionalMoney,
  recurringCommitments: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      monthlyAmount: z.number().finite().min(0).max(MAX_MONEY),
      currency: z.string().min(3).max(3),
    }),
  ),
  assumptions: z.record(z.string(), sharedAssumptionSchema),
  updatedAt: z.string().min(1),
});
