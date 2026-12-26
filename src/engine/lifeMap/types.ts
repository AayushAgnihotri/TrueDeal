import { DecisionWorkspace } from '../decisionStudio/types';
import {
  BaselineDiagnostics,
  TwinBaseline,
  TwinHorizonYears,
  TwinSimulation,
} from '../decisionTwin/types';

import { RecurringExpenseItem } from '../opportunityRadar/types';

export type LifeMapDecisionStatus =
  | 'active'
  | 'planned'
  | 'delayed'
  | 'rejected'
  | 'cancelled';

export interface LifeMapDecisionEntry {
  id: string;
  sourceKind: 'studio' | 'twin' | 'recurring';
  sourceId: string;
  title: string;
  status: LifeMapDecisionStatus;
  startMonth: number; // 1-indexed
  currency: string;
  conversionRateToPortfolio?: number;
  dependsOnEntryId?: string;
}

export interface LifeMapScenarioPreset {
  id: string;
  name: string;
  overrides: Record<
    string,
    {
      status?: LifeMapDecisionStatus;
      startMonth?: number;
    }
  >;
}

export interface LifeMapWorkspace {
  id: string;
  schemaVersion: number;
  title: string;
  baselineSyncedAt?: string;
  horizonYears: TwinHorizonYears;
  currency: string;
  baseline: TwinBaseline;
  entries: LifeMapDecisionEntry[];
  scenarios: LifeMapScenarioPreset[];
  createdAt: string;
  updatedAt: string;
}

export interface LifeMapSources {
  studios: DecisionWorkspace[];
  twins: TwinSimulation[];
  recurringExpenses?: RecurringExpenseItem[];
}

export interface LifeMapMonthlyPoint {
  month: number;
  income: number | null;
  fixedExpenses: number | null;
  variableExpenses: number | null;
  debtRepayments: number | null;
  oneTimeExpenses: number;
  recurringCommitments: number;
  netCashFlow: number | null;
  savingsBalance: number | null;
  outstandingDebt: number | null;
  netFinancialPosition: number | null;
  activeEntryIds: string[];
}

export type CollisionSeverity = 'warning' | 'critical';

export interface LifeMapCollision {
  id: string;
  type:
    | 'same_month_commitments'
    | 'monthly_deficit'
    | 'savings_shortfall'
    | 'debt_squeeze';
  severity: CollisionSeverity;
  month: number;
  title: string;
  explanation: string;
  contributingEntryIds: string[];
  contributingTitles: string[];
  financialImpact: number;
  causingAssumptions: string[];
  delayHelps: boolean;
  delaySuggestion?: string;
}

export interface LifeMapRunway {
  computable: boolean;
  currentSavings: number | null;
  averageMonthlyNetCashFlow: number | null;
  depletionMonth: number | null;
  minimumSavingsBalance: number | null;
  minimumSavingsMonth: number | null;
  recoveryMonth: number | null;
  summary: string;
  uncomputableReason?: string;
}

export interface DependencyIssue {
  entryId: string;
  entryTitle: string;
  dependsOnTitle: string;
  reason: string;
}

export interface LifeMapScenarioComparison {
  id: string;
  name: string;
  endingSavingsBalance: number | null;
  averageMonthlyNetCashFlow: number | null;
  endingNetPosition: number | null;
  collisionCount: number;
  depletionMonth: number | null;
}

export interface LifeMapPortfolioResult {
  diagnostics: BaselineDiagnostics;
  points: LifeMapMonthlyPoint[];
  runway: LifeMapRunway;
  collisions: LifeMapCollision[];
  dependencyIssues: DependencyIssue[];
  skippedDoubleCountedTitles: string[];
  currencyErrors: string[];
  sharedAssumptions: string[];
  conflictingAssumptions: string[];
  scenarioComparisons: LifeMapScenarioComparison[];
}
