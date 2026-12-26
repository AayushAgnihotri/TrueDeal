import { diagnoseBaseline } from '../decisionTwin/baseline';
import { stepDebtMonth } from '../decisionTwin/cashFlow';
import { round2 } from '../validate';
import { EntryMonthFlow, evaluateEntryAtMonth } from './cashFlow';
import { resolveDependenciesAndDeduplicate } from './dependencies';
import {
  LifeMapMonthlyPoint,
  LifeMapSources,
  LifeMapWorkspace,
} from './types';

export interface AggregationOutput {
  points: LifeMapMonthlyPoint[];
  perMonthEntryFlows: Record<number, EntryMonthFlow[]>;
  currencyErrors: string[];
  skippedDoubleCountedTitles: string[];
}

/**
 * Aggregates one shared baseline + all included, deduplicated decisions across the portfolio horizon.
 */
export function aggregateLifeMapCashFlow(
  workspace: LifeMapWorkspace,
  sources: LifeMapSources,
): AggregationOutput {
  const totalMonths = workspace.horizonYears * 12;
  const diag = diagnoseBaseline(workspace.baseline);
  const { includedEntries, skippedDoubleCountedTitles } =
    resolveDependenciesAndDeduplicate(workspace.entries, sources);

  const currencyErrorsSet = new Set<string>();
  const perMonthEntryFlows: Record<number, EntryMonthFlow[]> = {};
  const points: LifeMapMonthlyPoint[] = [];

  let savingsBalance: number | null = diag.canProjectSavings
    ? (workspace.baseline.currentSavings ?? 0)
    : null;
  let outstandingDebt: number | null = diag.canProjectDebt
    ? (workspace.baseline.existingDebt ?? 0)
    : null;
  let assetBasis = 0;

  for (let m = 1; m <= totalMonths; m++) {
    const yearIdx = Math.floor((m - 1) / 12);
    const activeFlows: EntryMonthFlow[] = [];

    for (const entry of includedEntries) {
      const res = evaluateEntryAtMonth(
        entry,
        workspace.currency,
        m,
        sources,
      );
      if (res.currencyError) {
        currencyErrorsSet.add(res.currencyError);
      }
      if (res.flow) {
        activeFlows.push(res.flow);
      }
    }
    perMonthEntryFlows[m] = activeFlows;

    const entryInflow = activeFlows.reduce((s, f) => s + f.inflow, 0);
    const entryRecurring = activeFlows.reduce(
      (s, f) => s + f.recurringOutflow,
      0,
    );
    const entryOneTime = activeFlows.reduce((s, f) => s + f.oneTimeOutflow, 0);
    const entryAsset = activeFlows.reduce(
      (s, f) => s + f.assetPurchaseOutflow,
      0,
    );
    assetBasis += entryAsset;

    let income: number | null = null;
    if (workspace.baseline.monthlyIncome !== undefined) {
      const growth =
        workspace.baseline.expectedIncomeGrowthPct !== undefined
          ? Math.pow(1 + workspace.baseline.expectedIncomeGrowthPct / 100, yearIdx)
          : 1;
      income = round2(workspace.baseline.monthlyIncome * growth + entryInflow);
    }

    const expGrowth =
      workspace.baseline.expectedExpenseGrowthPct !== undefined
        ? Math.pow(1 + workspace.baseline.expectedExpenseGrowthPct / 100, yearIdx)
        : 1;

    const fixedExpenses =
      workspace.baseline.monthlyFixedExpenses !== undefined
        ? round2(workspace.baseline.monthlyFixedExpenses * expGrowth)
        : null;
    const variableExpenses =
      workspace.baseline.monthlyVariableExpenses !== undefined
        ? round2(workspace.baseline.monthlyVariableExpenses * expGrowth)
        : null;

    let debtRepayments: number | null = null;
    if (diag.canProjectDebt && outstandingDebt !== null) {
      const step = stepDebtMonth(
        outstandingDebt,
        workspace.baseline.monthlyDebtRepayment ?? 0,
        workspace.baseline.annualDebtAprPct ?? 0,
      );
      debtRepayments = step.paymentMade;
      outstandingDebt = step.remainingDebt;
    }

    const oneTimeTotal = round2(entryOneTime + entryAsset);
    const recurringCommitments = round2(entryRecurring);

    let netCashFlow: number | null = null;
    if (income !== null && (fixedExpenses !== null || variableExpenses !== null)) {
      netCashFlow = round2(
        income -
          (fixedExpenses ?? 0) -
          (variableExpenses ?? 0) -
          (debtRepayments ?? 0) -
          recurringCommitments -
          oneTimeTotal,
      );
      if (savingsBalance !== null) {
        savingsBalance = round2(savingsBalance + netCashFlow);
      }
    }

    let netFinancialPosition: number | null = null;
    if (diag.canProjectNetPosition && savingsBalance !== null) {
      netFinancialPosition = round2(
        savingsBalance + assetBasis - (outstandingDebt ?? 0),
      );
    }

    points.push({
      month: m,
      income,
      fixedExpenses,
      variableExpenses,
      debtRepayments,
      oneTimeExpenses: oneTimeTotal,
      recurringCommitments,
      netCashFlow,
      savingsBalance,
      outstandingDebt,
      netFinancialPosition,
      activeEntryIds: activeFlows.map((f) => f.entryId),
    });
  }

  return {
    points,
    perMonthEntryFlows,
    currencyErrors: Array.from(currencyErrorsSet),
    skippedDoubleCountedTitles,
  };
}
