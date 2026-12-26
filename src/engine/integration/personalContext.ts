import { TwinBaseline } from '../decisionTwin/types';
import {
  AssumptionCategory,
  AssumptionSourceType,
  PersonalContext,
  SharedAssumption,
} from './types';

export function buildEmptyPersonalContext(
  currency = 'USD',
  nowIso = new Date().toISOString(),
): PersonalContext {
  return {
    schemaVersion: 1,
    preferredCurrency: currency,
    incomeFrequency: 'monthly',
    recurringCommitments: [],
    assumptions: {},
    updatedAt: nowIso,
  };
}

export function upsertContextAssumption(
  ctx: PersonalContext,
  params: {
    key: string;
    category: AssumptionCategory;
    label: string;
    value: number;
    unit: string;
    currency?: string;
    frequency?: SharedAssumption['frequency'];
    source?: string;
    sourceType?: AssumptionSourceType;
    effectiveDate?: string;
  },
  nowIso = new Date().toISOString(),
): PersonalContext {
  const prev = ctx.assumptions[params.key];
  const nextAssumption: SharedAssumption = {
    id: prev?.id ?? `asm-${params.key}`,
    key: params.key,
    category: params.category,
    label: params.label,
    value: params.value,
    unit: params.unit,
    currency: params.currency ?? ctx.preferredCurrency,
    frequency: params.frequency,
    source: params.source ?? 'Personal Context',
    sourceType: params.sourceType ?? 'user_entered',
    createdAt: prev?.createdAt ?? nowIso,
    updatedAt: nowIso,
    effectiveDate: params.effectiveDate,
    revision: (prev?.revision ?? 0) + 1,
  };

  return {
    ...ctx,
    assumptions: {
      ...ctx.assumptions,
      [params.key]: nextAssumption,
    },
    updatedAt: nowIso,
  };
}

/**
 * Maps PersonalContext into a TwinBaseline without overwriting any explicit overrides.
 * Missing context fields remain undefined (never silently zero-filled).
 */
export function contextToTwinBaseline(
  ctx: PersonalContext,
  existingOverrides: Partial<TwinBaseline> = {},
): TwinBaseline {
  const normalizedMonthlyIncome =
    ctx.monthlyIncome !== undefined
      ? ctx.incomeFrequency === 'annual'
        ? Math.round((ctx.monthlyIncome / 12) * 100) / 100
        : ctx.monthlyIncome
      : undefined;

  return {
    monthlyIncome: existingOverrides.monthlyIncome ?? normalizedMonthlyIncome,
    monthlyFixedExpenses:
      existingOverrides.monthlyFixedExpenses ?? ctx.fixedMonthlyExpenses,
    monthlyVariableExpenses:
      existingOverrides.monthlyVariableExpenses ?? ctx.variableMonthlyExpenses,
    currentSavings: existingOverrides.currentSavings ?? ctx.currentSavings,
    existingDebt: existingOverrides.existingDebt ?? ctx.outstandingDebt,
    monthlyDebtRepayment:
      existingOverrides.monthlyDebtRepayment ?? ctx.monthlyDebtRepayment,
    annualDebtAprPct: existingOverrides.annualDebtAprPct,
    expectedIncomeGrowthPct: existingOverrides.expectedIncomeGrowthPct,
    expectedExpenseGrowthPct: existingOverrides.expectedExpenseGrowthPct,
  };
}

/**
 * Checks whether a record's synced timestamp is older than PersonalContext.updatedAt.
 */
export function isRecordStaleRelativeToContext(
  recordSyncedAt: string | undefined,
  ctx: PersonalContext,
): boolean {
  if (!recordSyncedAt) return false;
  return Date.parse(ctx.updatedAt) > Date.parse(recordSyncedAt);
}
