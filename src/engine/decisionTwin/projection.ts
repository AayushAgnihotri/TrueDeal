import { round2 } from '../validate';
import { diagnoseBaseline } from './baseline';
import { stepDebtMonth } from './cashFlow';
import { evaluateEventsAtMonth } from './events';
import {
  AlternativeProjection,
  MonthlyProjectionPoint,
  TwinAlternativeInput,
  TwinSimulation,
  TwinStressConfig,
} from './types';

export function projectAlternative(
  sim: TwinSimulation,
  alt: TwinAlternativeInput,
  stressOverride?: TwinStressConfig,
): AlternativeProjection {
  const totalMonths = sim.horizonYears * 12;
  const diag = diagnoseBaseline(sim.baseline);
  const stress = stressOverride ?? sim.stress;
  const stressActive = stress.enabled;

  const baseIncome = sim.baseline.monthlyIncome;
  const baseExpenses =
    sim.baseline.monthlyFixedExpenses !== undefined ||
    sim.baseline.monthlyVariableExpenses !== undefined
      ? (sim.baseline.monthlyFixedExpenses ?? 0) +
        (sim.baseline.monthlyVariableExpenses ?? 0)
      : undefined;

  let cumulativeCashFlow: number | null = diag.canProjectCashFlow ? 0 : null;
  let savingsBalance: number | null = diag.canProjectSavings
    ? (sim.baseline.currentSavings ?? 0)
    : null;
  let outstandingDebt: number | null = diag.canProjectDebt
    ? (sim.baseline.existingDebt ?? 0)
    : null;

  // Track asset basis separately from permanent wealth loss
  let assetBasis = 0;

  let lowestSavingsBalance: number | null = savingsBalance;
  let negativeCashFlowMonths = 0;

  const points: MonthlyProjectionPoint[] = [];

  for (let m = 1; m <= totalMonths; m++) {
    const yearIdx = Math.floor((m - 1) / 12);
    const evImpact = evaluateEventsAtMonth(sim.events, m);

    // 1. Income
    let monthIncome: number | null = null;
    if (baseIncome !== undefined) {
      const growth =
        sim.baseline.expectedIncomeGrowthPct !== undefined
          ? Math.pow(1 + sim.baseline.expectedIncomeGrowthPct / 100, yearIdx)
          : 1;
      let rawIncome = baseIncome * growth;
      if (stressActive) {
        const inTempLoss =
          stress.temporaryIncomeLossMonths > 0 &&
          m >= stress.temporaryLossStartMonth &&
          m < stress.temporaryLossStartMonth + stress.temporaryIncomeLossMonths;
        rawIncome = inTempLoss
          ? 0
          : rawIncome * (1 - stress.incomeDropPct / 100);
      }
      monthIncome = round2(
        rawIncome +
          (alt.expectedMonthlyBenefit ?? 0) +
          evImpact.inflow,
      );
    }

    // 2. Expenses
    let monthExpenses: number | null = null;
    if (baseExpenses !== undefined) {
      const expGrowth =
        sim.baseline.expectedExpenseGrowthPct !== undefined
          ? Math.pow(1 + sim.baseline.expectedExpenseGrowthPct / 100, yearIdx)
          : 1;
      let rawExp = baseExpenses * expGrowth;
      if (stressActive) {
        rawExp = rawExp * (1 + stress.expenseSurgePct / 100);
      }
      monthExpenses = round2(
        rawExp + (alt.recurringMonthlyCost ?? 0) + evImpact.outflow,
      );
    }

    // 3. Debt repayment
    let debtPaid: number | null = null;
    if (diag.canProjectDebt && outstandingDebt !== null) {
      const apr =
        (sim.baseline.annualDebtAprPct ?? 0) +
        (stressActive ? stress.interestRateIncreasePct : 0);
      const step = stepDebtMonth(
        outstandingDebt,
        sim.baseline.monthlyDebtRepayment ?? 0,
        apr,
      );
      debtPaid = step.paymentMade;
      outstandingDebt = step.remainingDebt;
    }

    // 4. One-time cash flows (alternative initialCost at month 1, events, stress shock)
    const altInitialOutflow = m === 1 ? (alt.initialCost ?? 0) : 0;
    if (m === 1 && alt.isAssetPurchase && alt.initialCost) {
      assetBasis += alt.initialCost;
    }
    if (evImpact.assetPurchaseOutflow > 0) {
      assetBasis += evImpact.assetPurchaseOutflow;
    }

    const stressShock =
      stressActive &&
      stress.unexpectedOneTimeExpense > 0 &&
      m === stress.unexpectedExpenseMonth
        ? stress.unexpectedOneTimeExpense
        : 0;

    const oneTimeCashFlow = round2(
      evImpact.oneTimeInflow -
        evImpact.oneTimeOutflow -
        evImpact.assetPurchaseOutflow -
        altInitialOutflow -
        stressShock,
    );

    // 5. Net cash flow & cumulative balances
    let netCashFlow: number | null = null;
    if (monthIncome !== null && monthExpenses !== null) {
      netCashFlow = round2(
        monthIncome -
          monthExpenses -
          (debtPaid ?? 0) +
          oneTimeCashFlow,
      );
      if (netCashFlow < 0) negativeCashFlowMonths += 1;
      if (cumulativeCashFlow !== null) {
        cumulativeCashFlow = round2(cumulativeCashFlow + netCashFlow);
      }
      if (savingsBalance !== null) {
        savingsBalance = round2(savingsBalance + netCashFlow);
        if (
          lowestSavingsBalance === null ||
          savingsBalance < lowestSavingsBalance
        ) {
          lowestSavingsBalance = savingsBalance;
        }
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
      income: monthIncome,
      expenses: monthExpenses,
      debtRepayment: debtPaid,
      oneTimeCashFlow,
      netCashFlow,
      cumulativeCashFlow,
      savingsBalance,
      outstandingDebt,
      netFinancialPosition,
      activeEventIds: evImpact.activeEventIds,
    });
  }

  const last = points[points.length - 1];
  return {
    alternativeId: alt.id,
    alternativeName: alt.name,
    points,
    endingCumulativeCashFlow: last?.cumulativeCashFlow ?? null,
    endingSavingsBalance: last?.savingsBalance ?? null,
    endingDebt: last?.outstandingDebt ?? null,
    endingNetPosition: last?.netFinancialPosition ?? null,
    lowestSavingsBalance,
    negativeCashFlowMonths,
  };
}
