import { z } from 'zod';
import { MAX_MONEY } from '../validate';

export const decisionCategorySchema = z.enum([
  'career',
  'housing',
  'vehicle',
  'education',
  'technology',
  'business',
  'lifestyle',
  'custom',
]);

export const qualitativeLevelSchema = z.enum(['low', 'medium', 'high']);

const optionalMoney = z
  .number()
  .finite()
  .min(0, 'Amount cannot be negative')
  .max(MAX_MONEY, 'Amount exceeds supported maximum')
  .optional();

const optionalScore10 = z.number().finite().min(1).max(10).optional();

export const studioCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1, 'Criterion label is required').max(60),
  weight: z.number().finite().min(0).max(100),
  isCustom: z.boolean().optional(),
});

export const studioAlternativeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Alternative name is required').max(80),
  initialCost: optionalMoney,
  recurringMonthlyCost: optionalMoney,
  expectedMonthlyBenefit: optionalMoney,
  timeHoursPerWeek: z.number().finite().min(0).max(168).optional(),
  riskLevel: qualitativeLevelSchema.optional(),
  flexibility: qualitativeLevelSchema.optional(),
  convenienceScore: optionalScore10,
  longTermBenefitScore: optionalScore10,
  customScores: z.record(z.string(), optionalScore10).optional(),
  pros: z.array(z.string().max(160)),
  cons: z.array(z.string().max(160)),
  notes: z.string().max(1000),
});

export const scenarioModifierSchema = z.object({
  costMultiplier: z.number().finite().min(0.1).max(5),
  benefitMultiplier: z.number().finite().min(0).max(5),
  timeMultiplier: z.number().finite().min(0.1).max(5),
});

export const studioFollowUpSchema = z.object({
  status: z.enum(['pending', 'decided', 'skipped']),
  chosenAlternativeId: z.string().optional(),
  actualCost: optionalMoney,
  actualSavings: optionalMoney,
  journalNote: z.string().max(1000).optional(),
  updatedAt: z.string().optional(),
});

export const decisionWorkspaceSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.number().int().min(1),
  title: z.string().min(1, 'Decision title is required').max(120),
  category: decisionCategorySchema,
  description: z.string().max(1000),
  deadline: z.string().max(40).optional(),
  objective: z.string().max(400),
  horizonMonths: z.number().finite().int().min(1).max(600),
  criteria: z.array(studioCriterionSchema).min(1).max(12),
  alternatives: z
    .array(studioAlternativeSchema)
    .min(1, 'Add at least 1 alternative')
    .max(5, 'Maximum 5 alternatives supported'),
  scenarios: z.object({
    best: scenarioModifierSchema,
    expected: scenarioModifierSchema,
    worst: scenarioModifierSchema,
  }),
  archived: z.boolean().optional(),
  followUp: studioFollowUpSchema.optional(),
  personalContextSyncedAt: z.string().optional(),
  revisions: z
    .array(
      z.object({
        revision: z.number().int().min(1),
        savedAt: z.string().min(1),
        reason: z.string().min(1),
        previousMetric: z.number().finite().nullable(),
        newMetric: z.number().finite().nullable(),
      }),
    )
    .optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
