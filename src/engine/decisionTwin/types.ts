import { StudioAlternative } from '../decisionStudio/types';

export type TwinHorizonYears = 1 | 3 | 5 | 10;
export type TwinGranularity = 'monthly' | 'annual';

export type LifeEventType =
  | 'salary_change'
  | 'job_change'
  | 'temporary_income_loss'
  | 'relocation'
  | 'rent_increase'
  | 'property_purchase'
  | 'vehicle_purchase'
  | 'loan_repayment'
  | 'education_expense'
  | 'major_purchase'
  | 'recurring_expense_change'
  | 'custom';

export type EventFrequency = 'once' | 'monthly' | 'annual';
export type EventDirection = 'inflow' | 'outflow' | 'asset_purchase';

export interface LifeEvent {
  id: string;
  name: string;
  type: LifeEventType;
  startMonth: number; // 1-indexed month in simulation
  amount: number; // positive magnitude
  frequency: EventFrequency;
  durationMonths?: number; // undefined = until end of simulation (for recurring)
  annualGrowthPct?: number;
  direction: EventDirection;
  description?: string;
}

export interface TwinBaseline {
  monthlyIncome?: number;
  monthlyFixedExpenses?: number;
  monthlyVariableExpenses?: number;
  currentSavings?: number;
  existingDebt?: number;
  monthlyDebtRepayment?: number;
  annualDebtAprPct?: number;
  expectedIncomeGrowthPct?: number;
  expectedExpenseGrowthPct?: number;
}

export interface BaselineDiagnostics {
  canProjectCashFlow: boolean;
  canProjectSavings: boolean;
  canProjectDebt: boolean;
  canProjectNetPosition: boolean;
  missingFields: string[];
  notes: string[];
}

export interface TwinStressConfig {
  enabled: boolean;
  incomeDropPct: number; // 0..90
  expenseSurgePct: number; // 0..100
  unexpectedOneTimeExpense: number; // >= 0
  unexpectedExpenseMonth: number; // 1-indexed
  interestRateIncreasePct: number; // percentage points added to debt APR
  temporaryIncomeLossMonths: number; // 0..24 starting at month 1 or 2
  temporaryLossStartMonth: number;
}

export interface TwinAlternativeInput {
  id: string;
  name: string;
  initialCost?: number;
  recurringMonthlyCost?: number;
  expectedMonthlyBenefit?: number;
  isAssetPurchase?: boolean;
}

export interface TwinSimulation {
  id: string;
  schemaVersion: number;
  title: string;
  studioWorkspaceId?: string;
  baselineSyncedAt?: string;
  horizonYears: TwinHorizonYears;
  granularity: TwinGranularity;
  baseline: TwinBaseline;
  alternatives: TwinAlternativeInput[];
  events: LifeEvent[];
  stress: TwinStressConfig;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyProjectionPoint {
  month: number;
  income: number | null;
  expenses: number | null;
  debtRepayment: number | null;
  oneTimeCashFlow: number;
  netCashFlow: number | null;
  cumulativeCashFlow: number | null;
  savingsBalance: number | null;
  outstandingDebt: number | null;
  netFinancialPosition: number | null;
  activeEventIds: string[];
}

export interface AlternativeProjection {
  alternativeId: string;
  alternativeName: string;
  points: MonthlyProjectionPoint[];
  endingCumulativeCashFlow: number | null;
  endingSavingsBalance: number | null;
  endingDebt: number | null;
  endingNetPosition: number | null;
  lowestSavingsBalance: number | null;
  negativeCashFlowMonths: number;
}

export interface CrossoverAnalysis {
  valid: boolean;
  alternativeAName: string;
  alternativeBName: string;
  crossoverMonth: number | null;
  cumulativeDifferenceAtEnd: number | null;
  assumptions: string[];
  summary: string;
  uncomputableReason?: string;
}

export interface TwinComparisonResult {
  diagnostics: BaselineDiagnostics;
  baselineProjections: AlternativeProjection[];
  stressedProjections: AlternativeProjection[] | null;
  crossover: CrossoverAnalysis | null;
  baselineWinnerId: string | null;
  stressedWinnerId: string | null;
  rankingChangedUnderStress: boolean;
  limitations: string[];
}

export type StudioAltSource = Pick<
  StudioAlternative,
  'id' | 'name' | 'initialCost' | 'recurringMonthlyCost' | 'expectedMonthlyBenefit'
>;
