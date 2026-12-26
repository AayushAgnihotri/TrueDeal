import { z } from 'zod';
import { twinBaselineSchema } from '../decisionTwin/validation';

export const lifeMapDecisionStatusSchema = z.enum([
  'active',
  'planned',
  'delayed',
  'rejected',
  'cancelled',
]);

export const lifeMapDecisionEntrySchema = z.object({
  id: z.string().min(1),
  sourceKind: z.enum(['studio', 'twin', 'recurring']),
  sourceId: z.string().min(1),
  title: z.string().min(1).max(120),
  status: lifeMapDecisionStatusSchema,
  startMonth: z.number().finite().int().min(1).max(120),
  currency: z.string().min(3).max(3),
  conversionRateToPortfolio: z.number().finite().positive().optional(),
  dependsOnEntryId: z.string().optional(),
});

export const lifeMapScenarioPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  overrides: z.record(
    z.string(),
    z.object({
      status: lifeMapDecisionStatusSchema.optional(),
      startMonth: z.number().finite().int().min(1).max(120).optional(),
    }),
  ),
});

export const lifeMapWorkspaceSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.number().int().min(1),
  title: z.string().min(1).max(120),
  baselineSyncedAt: z.string().optional(),
  horizonYears: z.union([
    z.literal(1),
    z.literal(3),
    z.literal(5),
    z.literal(10),
  ]),
  currency: z.string().min(3).max(3),
  baseline: twinBaselineSchema,
  entries: z.array(lifeMapDecisionEntrySchema).max(25),
  scenarios: z.array(lifeMapScenarioPresetSchema).max(10),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});
