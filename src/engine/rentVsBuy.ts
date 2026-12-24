import { z } from 'zod';
import { BreakdownItem, CumulativePoint, EngineResult } from './types';
import { MAX_MONEY, round2 } from './validate';

export interface RentVsBuyInput {
  monthlyRent: number;
  annualRentIncreasePct: number;
  homePrice: number;
  downPaymentPct: number;
  mortgageRatePct: number;
  loanYears: number;
  annualPropertyTax: number;
  annualMaintenance: number;
  homeAppreciationPct: number;
  ownershipYears: number;
}

export interface RentVsBuyMetrics {
  rentTotalCost: number;
  buyNetCost: number;
  differenceTotal: number;
  winner: 'a' | 'b' | 'tie';
  monthlyMortgage: number;
  estimatedHomeValueAtEnd: number;
  remainingLoanBalance: number;
  breakEvenMonth: number | null;
  rentSeries: CumulativePoint[];
  buySeries: CumulativePoint[];
  headlineMessage: string;
}

export const rentVsBuySchema = z.object({
  monthlyRent: z.number().finite().min(0).max(MAX_MONEY),
  annualRentIncreasePct: z.number().finite().min(-20).max(50),
  homePrice: z.number().finite().min(0).max(MAX_MONEY),
  downPaymentPct: z.number().finite().min(0).max(100),
  mortgageRatePct: z.number().finite().min(0).max(40),
  loanYears: z.number().finite().min(1).max(40),
  annualPropertyTax: z.number().finite().min(0).max(MAX_MONEY),
  annualMaintenance: z.number().finite().min(0).max(MAX_MONEY),
  homeAppreciationPct: z.number().finite().min(-20).max(30),
  ownershipYears: z.number().finite().min(1).max(30),
});

function computeMonthlyMortgage(
  principal: number,
  annualRatePct: number,
  loanYears: number,
): number {
  const totalPayments = Math.round(loanYears * 12);
  if (principal <= 0 || totalPayments <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / totalPayments;
  const factor = Math.pow(1 + r, totalPayments);
  return (principal * r * factor) / (factor - 1);
}

export function compareRentVsBuy(
  rawInput: RentVsBuyInput,
): EngineResult<RentVsBuyMetrics> {
  const input = rentVsBuySchema.parse(rawInput);
  const warnings: string[] = [];

  const totalMonths = Math.max(1, Math.round(input.ownershipYears * 12));
  const downPayment = input.homePrice * (input.downPaymentPct / 100);
  const loanPrincipal = Math.max(0, input.homePrice - downPayment);
  const monthlyMortgage = computeMonthlyMortgage(
    loanPrincipal,
    input.mortgageRatePct,
    input.loanYears,
  );
  const monthlyRate = input.mortgageRatePct / 100 / 12;
  const monthlyTaxMaint =
    (input.annualPropertyTax + input.annualMaintenance) / 12;

  const rentSeries: CumulativePoint[] = [{ month: 0, cost: 0 }];
  const buySeries: CumulativePoint[] = [
    { month: 0, cost: round2(downPayment) },
  ];

  let cumRent = 0;
  let cumBuyOutflow = downPayment;
  let loanBalance = loanPrincipal;
  let breakEvenMonth: number | null = null;

  for (let m = 1; m <= totalMonths; m += 1) {
    const yearIdx = Math.floor((m - 1) / 12);
    const rentM =
      input.monthlyRent *
      Math.pow(1 + input.annualRentIncreasePct / 100, yearIdx);
    cumRent += rentM;

    const interestM = loanBalance * monthlyRate;
    const totalLoanMonths = Math.round(input.loanYears * 12);
    const mortgagePaidM = m <= totalLoanMonths ? monthlyMortgage : 0;
    const principalPaidM = Math.max(0, mortgagePaidM - interestM);
    loanBalance = Math.max(0, loanBalance - principalPaidM);

    cumBuyOutflow += mortgagePaidM + monthlyTaxMaint;

    const homeValueM =
      input.homePrice * Math.pow(1 + input.homeAppreciationPct / 100, m / 12);
    const netEquityM = homeValueM - loanBalance;
    const buyNetM = cumBuyOutflow - netEquityM;

    rentSeries.push({ month: m, cost: round2(cumRent) });
    buySeries.push({ month: m, cost: round2(buyNetM) });

    if (breakEvenMonth === null && buyNetM < cumRent) {
      breakEvenMonth = m;
    }
  }

  const rentTotalCost = rentSeries[rentSeries.length - 1].cost;
  const buyNetCost = buySeries[buySeries.length - 1].cost;
  const estimatedHomeValueAtEnd = round2(
    input.homePrice *
      Math.pow(1 + input.homeAppreciationPct / 100, input.ownershipYears),
  );
  const remainingLoanBalance = round2(loanBalance);

  let winner: 'a' | 'b' | 'tie' = 'tie';
  if (rentTotalCost < buyNetCost) winner = 'a';
  else if (buyNetCost < rentTotalCost) winner = 'b';

  const differenceTotal = round2(Math.abs(rentTotalCost - buyNetCost));

  const headlineMessage =
    winner === 'b'
      ? breakEvenMonth !== null
        ? `Buying becomes cheaper than renting after ${breakEvenMonth} months.`
        : 'Buying has lower net cost over this period.'
      : winner === 'a'
        ? `Renting saves ${round2(differenceTotal)} net over ${input.ownershipYears} years.`
        : 'Renting and buying have equal net cost over this period.';

  const breakdown: BreakdownItem[] = [
    { label: `Total rent (${totalMonths} mo)`, amount: rentTotalCost },
    { label: 'Down payment', amount: round2(downPayment) },
    { label: 'Monthly mortgage payment', amount: round2(monthlyMortgage) },
    { label: 'Buy net cost (after equity)', amount: buyNetCost },
  ];

  return {
    value: {
      rentTotalCost,
      buyNetCost,
      differenceTotal,
      winner,
      monthlyMortgage: round2(monthlyMortgage),
      estimatedHomeValueAtEnd,
      remainingLoanBalance,
      breakEvenMonth,
      rentSeries,
      buySeries,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}
