import { DecisionSnapshotRevision } from '../integration/types';

export type DecisionCategory =
  | 'career'
  | 'housing'
  | 'vehicle'
  | 'education'
  | 'technology'
  | 'business'
  | 'lifestyle'
  | 'custom';

export type BuiltInCriterionId =
  | 'financial'
  | 'time'
  | 'risk'
  | 'flexibility'
  | 'convenience'
  | 'longTermBenefit';

export type QualitativeLevel = 'low' | 'medium' | 'high';

export interface StudioCriterion {
  id: string;
  label: string;
  weight: number;
  isCustom?: boolean;
}

export interface StudioAlternative {
  id: string;
  name: string;
  initialCost?: number;
  recurringMonthlyCost?: number;
  expectedMonthlyBenefit?: number;
  timeHoursPerWeek?: number;
  riskLevel?: QualitativeLevel;
  flexibility?: QualitativeLevel;
  convenienceScore?: number; // 1–10
  longTermBenefitScore?: number; // 1–10
  customScores?: Record<string, number | undefined>; // 1–10
  pros: string[];
  cons: string[];
  notes: string;
}

export interface ScenarioModifier {
  costMultiplier: number;
  benefitMultiplier: number;
  timeMultiplier: number;
}

export interface StudioScenarios {
  best: ScenarioModifier;
  expected: ScenarioModifier;
  worst: ScenarioModifier;
}

export interface StudioFollowUp {
  status: 'pending' | 'decided' | 'skipped';
  chosenAlternativeId?: string;
  actualCost?: number;
  actualSavings?: number;
  journalNote?: string;
  updatedAt?: string;
}

export interface DecisionWorkspace {
  id: string;
  schemaVersion: number;
  title: string;
  category: DecisionCategory;
  description: string;
  deadline?: string;
  objective: string;
  horizonMonths: number;
  criteria: StudioCriterion[];
  alternatives: StudioAlternative[];
  scenarios: StudioScenarios;
  archived?: boolean;
  followUp?: StudioFollowUp;
  personalContextSyncedAt?: string;
  revisions?: DecisionSnapshotRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface CategoryFieldConfig {
  label: string;
  showInitialCost: boolean;
  initialCostLabel: string;
  showRecurringCost: boolean;
  recurringCostLabel: string;
  showExpectedBenefit: boolean;
  expectedBenefitLabel: string;
  showTimeHours: boolean;
  timeHoursLabel: string;
}

export interface NormalizedCriterion extends StudioCriterion {
  normalizedWeight: number; // 0..1
  weightPct: number; // 0..100
}

export interface CriterionBreakdown {
  criterionId: string;
  label: string;
  normalizedWeight: number;
  rawScore: number | null; // 0..100 or null if missing
  weightedContribution: number;
  isMissing: boolean;
}

export interface EvaluatedAlternative {
  id: string;
  name: string;
  financialKnown: boolean;
  totalCost: number | null;
  totalBenefit: number | null;
  netFinancialCost: number | null; // lower is better (cost - benefit)
  monthlyNetCost: number | null;
  missingFinancialFields: string[];
  preferenceScore: number | null; // 0..100 based only on known criteria
  knownCriteriaCoveragePct: number;
  missingCriteria: string[];
  criterionBreakdown: CriterionBreakdown[];
  riskIndicator: QualitativeLevel | 'unknown';
  topDrivers: string[];
  pros: string[];
  cons: string[];
  notes: string;
}

export interface DecisionFlipPoint {
  id: string;
  title: string;
  metric: string;
  valid: boolean;
  thresholdValue: number | null;
  unit: 'money' | 'money_per_month' | 'percent_weight' | 'none';
  reasoning: string;
  uncomputableReason?: string;
}

export interface ScenarioAlternativeOutcome {
  alternativeId: string;
  name: string;
  netFinancialCost: number | null;
  preferenceScore: number | null;
}

export interface ScenarioOutcome {
  key: 'best' | 'expected' | 'worst';
  label: string;
  financialLeaderId: string | null;
  preferenceLeaderId: string | null;
  outcomes: ScenarioAlternativeOutcome[];
}

export interface StudioEvaluationResult {
  normalizedCriteria: NormalizedCriterion[];
  weightWarnings: string[];
  alternatives: EvaluatedAlternative[];
  financialLeaderId: string | null;
  preferenceLeaderId: string | null;
  leadersDiffer: boolean;
  keyTradeOffs: string[];
  assumptions: string[];
  uncertainties: string[];
  flipPoints: DecisionFlipPoint[];
  scenarios: ScenarioOutcome[];
  preferenceChangesAcrossScenarios: boolean;
  financialChangesAcrossScenarios: boolean;
  mostSensitiveAssumption: string;
}
