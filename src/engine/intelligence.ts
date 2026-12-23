import { formatMoney } from './format';
import { BreakdownItem } from './types';
import { round2 } from './validate';

export interface OpportunityCostResult {
  principal: number;
  years: number;
  annualReturnPct: number;
  futureValue: number;
  investmentGain: number;
}

export interface CostDriverInsight {
  topLabel: string;
  topAmount: number;
  topSharePct: number;
  summary: string;
}

export interface DecisionIntelligenceReport {
  topDriver: CostDriverInsight | null;
  secondaryInsights: string[];
  opportunityCost: OpportunityCostResult | null;
}

export function calculateOpportunityCost(
  principal: number,
  years: number,
  annualReturnPct: number,
): OpportunityCostResult {
  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const safeYears = Math.max(0, Number.isFinite(years) ? years : 0);
  const safeRate = Math.max(-50, Math.min(100, Number.isFinite(annualReturnPct) ? annualReturnPct : 0));

  const futureValue = round2(
    safePrincipal * Math.pow(1 + safeRate / 100, safeYears),
  );
  const investmentGain = round2(futureValue - safePrincipal);

  return {
    principal: round2(safePrincipal),
    years: round2(safeYears),
    annualReturnPct: round2(safeRate),
    futureValue,
    investmentGain,
  };
}

export function analyzeTopCostDriver(
  breakdown: BreakdownItem[],
  currency: string,
  locale: string,
): CostDriverInsight | null {
  const positives = breakdown.filter((b) => !b.isDeduction && b.amount > 0);
  if (positives.length === 0) return null;

  const grossTotal = positives.reduce((sum, item) => sum + item.amount, 0);
  if (grossTotal <= 0) return null;

  const sorted = [...positives].sort((a, b) => b.amount - a.amount);
  const top = sorted[0];
  const sharePct = Math.round((top.amount / grossTotal) * 100);

  return {
    topLabel: top.label,
    topAmount: round2(top.amount),
    topSharePct: sharePct,
    summary: `${top.label} drives ${sharePct}% of gross cost (${formatMoney(top.amount, currency, locale)}).`,
  };
}

export function buildJobTimeIntelligence(
  hoursA: number,
  hoursB: number,
): string[] {
  const diffPerMonth = round2(Math.abs(hoursA - hoursB));
  if (diffPerMonth <= 0) {
    return ['Both jobs require the exact same monthly time commitment.'];
  }
  const hoursPerYear = Math.round(diffPerMonth * 12);
  const workDaysPerYear = Math.round((hoursPerYear / 8) * 10) / 10;
  const lighterJob = hoursA > hoursB ? 'Job B' : 'Job A';

  return [
    `${lighterJob} reclaims ${diffPerMonth} hrs/month (${hoursPerYear} hrs/year) — equal to ${workDaysPerYear} full 8-hour days every year.`,
  ];
}

export function buildProductMarginIntelligence(
  totalA: number,
  totalB: number,
  months: number,
  nameA: string,
  nameB: string,
  currency: string,
  locale: string,
): string[] {
  const diff = round2(Math.abs(totalA - totalB));
  if (diff === 0 || months <= 0) {
    return ['Both options have identical total cost over this period.'];
  }
  const winnerName = totalA < totalB ? nameA : nameB;
  const loserName = totalA < totalB ? nameB : nameA;
  const monthlyMargin = round2(diff / months);
  const maxTotal = Math.max(totalA, totalB, 1);
  const marginPct = Math.round((diff / maxTotal) * 100);

  return [
    `${winnerName} leads by ${marginPct}% (${formatMoney(diff, currency, locale)}). ${winnerName} stays ahead unless its costs rise by more than ${formatMoney(monthlyMargin, currency, locale)}/mo relative to ${loserName}.`,
  ];
}
