export type AssumptionSourceType =
  | 'user_entered'
  | 'verified_observation'
  | 'imported'
  | 'calculated';

export type AssumptionCategory =
  | 'income'
  | 'housing'
  | 'vehicle'
  | 'debt'
  | 'savings'
  | 'subscription'
  | 'product'
  | 'time'
  | 'custom';

export interface SharedAssumption {
  id: string;
  key: string;
  category: AssumptionCategory;
  label: string;
  value: number;
  unit: string;
  currency?: string;
  frequency?: 'once' | 'monthly' | 'annual' | 'hourly';
  source: string;
  sourceType: AssumptionSourceType;
  createdAt: string;
  updatedAt: string;
  effectiveDate?: string;
  revision: number;
}

export interface ContextRecurringCommitment {
  id: string;
  name: string;
  monthlyAmount: number;
  currency: string;
}

export interface PersonalContext {
  schemaVersion: number;
  preferredCurrency: string;
  monthlyIncome?: number;
  incomeFrequency: 'monthly' | 'annual';
  fixedMonthlyExpenses?: number;
  variableMonthlyExpenses?: number;
  currentSavings?: number;
  outstandingDebt?: number;
  monthlyDebtRepayment?: number;
  valueOfTimePerHour?: number;
  recurringCommitments: ContextRecurringCommitment[];
  assumptions: Record<string, SharedAssumption>;
  updatedAt: string;
}

export type DecisionLifecycleStage =
  | 'considering'
  | 'simulated'
  | 'planned'
  | 'active'
  | 'monitoring'
  | 'reassessment'
  | 'completed';

export interface DecisionSnapshotRevision {
  revision: number;
  savedAt: string;
  reason: string;
  previousMetric: number | null;
  newMetric: number | null;
}

export interface AssumptionImpactPreview {
  targetKind: 'studio' | 'twin' | 'lifemap';
  targetId: string;
  targetTitle: string;
  affectedAssumptionKey: string;
  previousValue: number | null;
  newValue: number;
  oldSummaryMetric: number | null;
  newSummaryMetric: number | null;
  delta: number | null;
  preferenceChanged: boolean;
  isStale: boolean;
  explanation: string;
}
