import { BaselineDiagnostics, TwinBaseline } from './types';

/**
 * Evaluates which financial trajectories can be computed from the user's baseline
 * without silently assuming missing values are zero.
 */
export function diagnoseBaseline(baseline: TwinBaseline): BaselineDiagnostics {
  const missingFields: string[] = [];
  const notes: string[] = [];

  const hasIncome = baseline.monthlyIncome !== undefined;
  const hasFixed = baseline.monthlyFixedExpenses !== undefined;
  const hasVariable = baseline.monthlyVariableExpenses !== undefined;
  const hasSavings = baseline.currentSavings !== undefined;
  const hasDebt = baseline.existingDebt !== undefined;

  if (!hasIncome) missingFields.push('Monthly income');
  if (!hasFixed) missingFields.push('Monthly fixed expenses');
  if (!hasVariable) missingFields.push('Monthly variable expenses');
  if (!hasSavings) missingFields.push('Current savings');
  if (!hasDebt) missingFields.push('Existing debt');

  const canProjectCashFlow = hasIncome && (hasFixed || hasVariable);
  const canProjectSavings = hasSavings && canProjectCashFlow;
  const canProjectDebt = hasDebt && baseline.monthlyDebtRepayment !== undefined;
  const canProjectNetPosition =
    canProjectSavings && (!hasDebt || canProjectDebt);

  if (!canProjectCashFlow) {
    notes.push(
      'Enter monthly income and at least fixed or variable expenses to project full monthly cash flow.',
    );
  }
  if (!hasSavings) {
    notes.push(
      'Current savings is omitted, so ending savings balance and net financial position are not fabricated.',
    );
  }
  if (hasDebt && baseline.monthlyDebtRepayment === undefined) {
    notes.push(
      'Existing debt is entered without a monthly debt repayment amount; debt payoff trajectory cannot be projected.',
    );
  }

  return {
    canProjectCashFlow,
    canProjectSavings,
    canProjectDebt,
    canProjectNetPosition,
    missingFields,
    notes,
  };
}

export const ILLUSTRATIVE_BASELINE: TwinBaseline = {
  monthlyIncome: 5000,
  monthlyFixedExpenses: 2200,
  monthlyVariableExpenses: 900,
  currentSavings: 12000,
  existingDebt: 8000,
  monthlyDebtRepayment: 300,
  annualDebtAprPct: 6,
  expectedIncomeGrowthPct: 3,
  expectedExpenseGrowthPct: 2.5,
};
