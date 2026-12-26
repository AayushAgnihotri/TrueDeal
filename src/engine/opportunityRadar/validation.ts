import { z } from 'zod';
import { MAX_MONEY } from '../validate';

const optionalMoney = z
  .number()
  .finite()
  .min(0, 'Amount cannot be negative')
  .max(MAX_MONEY, 'Amount exceeds supported maximum')
  .optional();

export const dataConfidenceSchema = z.enum([
  'verified_observation',
  'user_entered',
  'calculated_estimate',
]);

export const opportunityStatusSchema = z.enum([
  'new',
  'investigating',
  'action_required',
  'resolved',
  'dismissed',
]);

export const opportunityTypeSchema = z.enum([
  'target_price_reached',
  'price_increased',
  'price_decreased',
  'assumptions_changed',
  'actual_exceeds_estimate',
  'renewal_approaching',
  'annual_savings_identified',
  'trajectory_changed',
  'preference_changed',
]);

export const priceObservationSchema = z.object({
  id: z.string().min(1),
  price: z.number().finite().min(0).max(MAX_MONEY),
  observedAt: z.string().min(1),
  sourceLabel: z.string().min(1).max(120),
  confidence: dataConfidenceSchema,
});

export const watchlistItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  url: z.string().max(500).optional(),
  merchant: z.string().min(1).max(80),
  currency: z.string().min(3).max(3),
  currentPrice: optionalMoney,
  targetPrice: z.number().finite().min(0).max(MAX_MONEY),
  maxPrice: optionalMoney,
  paused: z.boolean(),
  history: z.array(priceObservationSchema).max(200),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const recurringExpenseSchema = z.object({
  id: z.string().min(1),
  serviceName: z.string().min(1).max(100),
  amount: z.number().finite().min(0).max(MAX_MONEY),
  previousAmount: optionalMoney,
  currency: z.string().min(3).max(3),
  frequency: z.enum(['monthly', 'annual']),
  nextRenewalDate: z.string().min(4).max(20),
  reminderDaysBefore: z.number().finite().int().min(0).max(90),
  cancellationDeadline: z.string().max(20).optional(),
  paused: z.boolean(),
  notes: z.string().max(500),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const monitoredDecisionSchema = z.object({
  id: z.string().min(1),
  sourceKind: z.enum(['studio', 'twin', 'lifemap']),
  sourceId: z.string().min(1),
  title: z.string().min(1).max(120),
  currency: z.string().min(3).max(3),
  paused: z.boolean(),
  originalSnapshot: z.object({
    initialCost: optionalMoney,
    recurringMonthlyCost: optionalMoney,
    expectedMonthlyBenefit: optionalMoney,
    preferredId: z.string().optional(),
    preferredName: z.string().optional(),
  }),
  actuals: z.object({
    initialCost: optionalMoney,
    recurringMonthlyCost: optionalMoney,
    expectedMonthlyBenefit: optionalMoney,
    observedAt: z.string().optional(),
    notes: z.string().max(500).optional(),
  }),
  lastCheckedAt: z.string().min(1),
});

export const opportunityItemSchema = z.object({
  id: z.string().min(1),
  dedupeKey: z.string().min(1),
  type: opportunityTypeSchema,
  status: opportunityStatusSchema,
  title: z.string().min(1),
  explanation: z.string().min(1),
  triggeringObservation: z.string().min(1),
  previousValue: z.string().optional(),
  updatedValue: z.string().optional(),
  estimatedImpact: z.number().finite().optional(),
  currency: z.string().min(3).max(3),
  confidence: dataConfidenceSchema,
  sourceAttribution: z.string().min(1),
  timestamp: z.string().min(1),
  decisionRef: z
    .object({
      kind: z.enum(['studio', 'twin', 'lifemap', 'watchlist', 'recurring']),
      id: z.string().min(1),
      title: z.string().min(1),
    })
    .optional(),
  recommendedAction: z.string().min(1),
  materiality: z.enum(['material', 'minor']).optional(),
});

export const radarNotificationPrefsSchema = z.object({
  inAppAlerts: z.boolean(),
  renewalReminders: z.boolean(),
  priceTargetAlerts: z.boolean(),
  driftAlerts: z.boolean(),
  quietHoursStart: z.string().optional(),
  quietHoursEnd: z.string().optional(),
  monitoringPaused: z.boolean(),
});

export const radarStateSnapshotSchema = z.object({
  schemaVersion: z.number().int().min(1),
  watchlists: z.array(watchlistItemSchema).max(100),
  recurringExpenses: z.array(recurringExpenseSchema).max(100),
  monitoredDecisions: z.array(monitoredDecisionSchema).max(100),
  opportunities: z.array(opportunityItemSchema).max(500),
  notificationPrefs: radarNotificationPrefsSchema,
});
