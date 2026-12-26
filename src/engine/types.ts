export interface BreakdownItem {
  label: string;
  amount: number;
  isDeduction?: boolean;
  unit?: 'money' | 'hours';
}

export interface EngineResult<T> {
  value: T;
  breakdown: BreakdownItem[];
  warnings: string[];
}

export interface DeviceTcoInput {
  purchasePrice: number;
  accessories: number;
  setupOneTime: number;
  extendedWarranty: number;
  monthlyRecurring: number;
  expectedRepairs: number;
  ownershipYears: number;
  resaleValue: number;
  hoursPerDay?: number;
  usesPerYear?: number;
}

export interface TcoMetrics {
  totalCost: number;
  months: number;
  days: number;
  perMonth: number | null;
  perDay: number | null;
  perUse: number | null;
  perHourOfUse: number | null;
  upfrontCost: number;
  runningPerMonth: number;
  resaleValue: number;
}

export interface ApplianceTcoInput {
  purchasePrice: number;
  installation: number;
  powerWatts: number;
  hoursPerDay: number;
  daysPerYear: number;
  tariffPerKWh: number;
  annualMaintenance: number;
  expectedRepairs: number;
  ownershipYears: number;
  resaleValue: number;
  ratedKWhPerYear?: number;
}

export interface ApplianceTcoMetrics extends TcoMetrics {
  kWhPerYear: number;
  energyCost: number;
}

export interface SubscriptionTcoInput {
  monthlyPrice: number;
  durationMonths: number;
  annualIncreasePct: number;
  usesPerMonth: number;
  monthsActuallyUsed?: number;
}

export interface SubscriptionTcoMetrics {
  totalCost: number;
  averagePerMonth: number | null;
  costPerUse: number | null;
  effectiveCostPerUse: number | null;
  wastedSpend: number;
  monthlyPrices: number[];
}

export interface SubscriptionPlanCompareInput {
  monthlyPrice: number;
  annualPrice: number;
  months: number;
}

export type SubscriptionCompareStatus =
  | 'annual_cheaper'
  | 'monthly_cheaper'
  | 'equal';

export interface SubscriptionPlanCompareMetrics {
  monthlyPlanTotal: number;
  annualPlanTotal: number;
  savingWithAnnual: number;
  breakEvenMonths: number | null;
  status: SubscriptionCompareStatus;
  message: string;
}

export type BreakEvenStatus = 'crosses' | 'always_a' | 'always_b' | 'equal';

export interface ProductCompareMetrics {
  optionA: TcoMetrics;
  optionB: TcoMetrics;
  differenceTotal: number;
  differencePerMonth: number | null;
  winner: 'a' | 'b' | 'tie';
  breakEvenStatus: BreakEvenStatus;
  breakEvenMonths: number | null;
  breakEvenMessage: string;
}

export interface JobOfferInput {
  monthlySalary: number;
  monthlyBenefitsValue: number;
  commuteCostPerMonth: number;
  workHoursPerDay: number;
  commuteHoursPerDay: number;
  workDaysPerMonth: number;
  otherMonthlyCosts: number;
}

export interface JobMetrics {
  netMonthly: number;
  committedHours: number;
  effectiveHourly: number | null;
  netValueAtRate: number;
}

export type JobThresholdStatus =
  | 'threshold'
  | 'a_dominates'
  | 'b_dominates'
  | 'equal';

export interface JobCompareMetrics {
  jobA: JobMetrics;
  jobB: JobMetrics;
  valueOfTimePerHour: number;
  winnerByTimeValue: 'a' | 'b' | 'tie';
  winnerByHourly: 'a' | 'b' | 'tie';
  thresholdStatus: JobThresholdStatus;
  valueOfTimeThreshold: number | null;
  headlineMessage: string;
}

export interface CumulativePoint {
  month: number;
  cost: number;
}

export interface CostTimeThresholdMetrics {
  combinedCostA: number;
  combinedCostB: number;
  winner: 'a' | 'b' | 'tie';
  thresholdStatus: JobThresholdStatus;
  valueOfTimeThreshold: number | null;
  message: string;
}

export interface ThreeWayOptionInput {
  id: 'a' | 'b' | 'c';
  name: string;
  upfrontCost: number;
  monthlyCost: number;
  resaleOrCredit: number;
  ownershipMonths: number;
}

export interface ThreeWayRankedOption {
  id: 'a' | 'b' | 'c';
  name: string;
  totalCost: number;
  perMonth: number | null;
  rank: 1 | 2 | 3;
}

export interface ThreeWayMetrics {
  ranked: ThreeWayRankedOption[];
  winner: 'a' | 'b' | 'c' | 'tie';
  winnerName: string;
  savingsVsSecond: number;
  savingsVsWorst: number;
  headlineMessage: string;
}

export interface BuyRentLeaseInput {
  ownershipYears: number;
  buyPrice: number;
  buyMonthlyUpkeep: number;
  buyResaleValue: number;
  rentDeposit: number;
  rentMonthlyFee: number;
  leaseDownPayment: number;
  leaseMonthlyPayment: number;
  leaseEndFee: number;
}

export interface RepairVsReplaceInput {
  repairCost: number;
  currentItemResaleNow: number;
  expectedRemainingMonthsAfterRepair: number;
  monthlyUpkeepCurrent: number;
  newItemPrice: number;
  newItemLifespanMonths: number;
  newItemMonthlyUpkeep: number;
  newItemResaleAtEnd: number;
  horizonMonths: number;
}

export interface RepairVsReplaceMetrics {
  repairTotalCost: number;
  replaceTotalCost: number;
  repairMonthlyCost: number | null;
  replaceMonthlyCost: number | null;
  winner: 'repair' | 'replace' | 'tie';
  savings: number;
  breakEvenMonths: number | null;
  headlineMessage: string;
}

export interface BillOptimizerInput {
  currentMonthlyBill: number;
  newMonthlyBill: number;
  switchingFee: number;
  earlyTerminationFee: number;
  contractMonths: number;
  annualRateIncreasePct: number;
}

export interface BillOptimizerMetrics {
  currentTotal: number;
  optimizedTotal: number;
  netSavings: number;
  monthlySavings: number;
  annualizedSavings: number;
  breakEvenMonths: number | null;
  worthSwitching: boolean;
  headlineMessage: string;
}

export interface EducationRoiInput {
  tuitionAndFees: number;
  booksAndSupplies: number;
  programMonths: number;
  foregoneMonthlyIncome: number;
  expectedMonthlySalaryIncrease: number;
  evaluationYears: number;
  annualRaisePct: number;
}

export interface EducationRoiMetrics {
  directCost: number;
  opportunityCost: number;
  totalInvestment: number;
  grossEarningsGain: number;
  netRoiAmount: number;
  roiPercent: number | null;
  paybackMonths: number | null;
  headlineMessage: string;
}
