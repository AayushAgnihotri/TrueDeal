import {
  BreakdownItem,
  BuyRentLeaseInput,
  EngineResult,
  ThreeWayMetrics,
  ThreeWayOptionInput,
  ThreeWayRankedOption,
} from './types';
import { round2, safeDivide } from './validate';

/**
 * Compares three competing options over an equal horizon and ranks them by net total cost.
 */
export function compareThreeOptions(
  options: [ThreeWayOptionInput, ThreeWayOptionInput, ThreeWayOptionInput],
): EngineResult<ThreeWayMetrics> {
  const warnings: string[] = [];
  const breakdown: BreakdownItem[] = [];

  const computed = options.map((opt) => {
    const months = Math.max(1, round2(opt.ownershipMonths));
    const totalCost = round2(
      Math.max(0, opt.upfrontCost) +
        Math.max(0, opt.monthlyCost) * months -
        Math.max(0, opt.resaleOrCredit),
    );
    const perMonth = safeDivide(
      totalCost,
      months,
      warnings,
      `Invalid horizon for ${opt.name}`,
    );
    breakdown.push({
      label: `${opt.name} — Net total`,
      amount: totalCost,
    });
    return {
      id: opt.id,
      name: opt.name,
      totalCost,
      perMonth,
    };
  });

  const sorted = [...computed].sort((x, y) => x.totalCost - y.totalCost);
  const ranked: ThreeWayRankedOption[] = sorted.map((item, idx) => ({
    ...item,
    rank: (idx + 1) as 1 | 2 | 3,
  }));

  const best = ranked[0];
  const second = ranked[1];
  const worst = ranked[2];
  const isTie = Math.abs(best.totalCost - second.totalCost) < 0.01;

  const savingsVsSecond = round2(second.totalCost - best.totalCost);
  const savingsVsWorst = round2(worst.totalCost - best.totalCost);
  const winner: ThreeWayMetrics['winner'] = isTie ? 'tie' : best.id;
  const winnerName = isTie ? `${best.name} & ${second.name}` : best.name;

  const headlineMessage = isTie
    ? `${best.name} and ${second.name} tie as lowest total cost`
    : `${best.name} wins — saves ${savingsVsSecond.toFixed(0)} vs ${second.name} and ${savingsVsWorst.toFixed(0)} vs ${worst.name}`;

  return {
    value: {
      ranked,
      winner,
      winnerName,
      savingsVsSecond,
      savingsVsWorst,
      headlineMessage,
    },
    breakdown,
    warnings,
  };
}

/**
 * Evaluates Buy vs Rent vs Lease over a shared ownership horizon using the 3-way comparison engine.
 */
export function evaluateThreeWayBuyRentLease(
  input: BuyRentLeaseInput,
): EngineResult<ThreeWayMetrics> {
  const months = Math.max(1, round2(input.ownershipYears * 12));

  const buyOption: ThreeWayOptionInput = {
    id: 'a',
    name: 'Buy',
    upfrontCost: input.buyPrice,
    monthlyCost: input.buyMonthlyUpkeep,
    resaleOrCredit: input.buyResaleValue,
    ownershipMonths: months,
  };

  // Security deposit is assumed returned at exit, so net deposit credit equals deposit paid.
  const rentOption: ThreeWayOptionInput = {
    id: 'b',
    name: 'Rent',
    upfrontCost: input.rentDeposit,
    monthlyCost: input.rentMonthlyFee,
    resaleOrCredit: input.rentDeposit,
    ownershipMonths: months,
  };

  const leaseOption: ThreeWayOptionInput = {
    id: 'c',
    name: 'Lease',
    upfrontCost: input.leaseDownPayment + input.leaseEndFee,
    monthlyCost: input.leaseMonthlyPayment,
    resaleOrCredit: 0,
    ownershipMonths: months,
  };

  const result = compareThreeOptions([buyOption, rentOption, leaseOption]);
  if (input.buyResaleValue > input.buyPrice) {
    result.warnings.push('Buy resale value exceeds purchase price.');
  }
  return result;
}
