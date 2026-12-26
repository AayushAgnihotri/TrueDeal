/// <reference types="jest" />

import {
  compareThreeOptions,
  evaluateBillOptimizer,
  evaluateEducationRoi,
  evaluateRepairVsReplace,
  evaluateThreeWayBuyRentLease,
} from '../index';

describe('P3 3-Way Comparison Engine', () => {
  it('ranks three options and computes savings vs second and worst', () => {
    const res = compareThreeOptions([
      {
        id: 'a',
        name: 'Buy',
        upfrontCost: 20000,
        monthlyCost: 150,
        resaleOrCredit: 8000,
        ownershipMonths: 36,
      },
      {
        id: 'b',
        name: 'Rent',
        upfrontCost: 500,
        monthlyCost: 600,
        resaleOrCredit: 500,
        ownershipMonths: 36,
      },
      {
        id: 'c',
        name: 'Lease',
        upfrontCost: 2000,
        monthlyCost: 420,
        resaleOrCredit: 0,
        ownershipMonths: 36,
      },
    ]);

    expect(res.value.winner).toBe('c'); // Lease: 2000 + 420*36 = 17120; Buy: 20000 + 5400 - 8000 = 17400; Rent: 21600
    expect(res.value.ranked.map((r) => r.name)).toEqual(['Lease', 'Buy', 'Rent']);
    expect(res.value.savingsVsSecond).toBe(280);
    expect(res.value.savingsVsWorst).toBe(4480);
  });

  it('evaluates Buy vs Rent vs Lease and warns when resale exceeds price', () => {
    const res = evaluateThreeWayBuyRentLease({
      ownershipYears: 3,
      buyPrice: 25000,
      buyMonthlyUpkeep: 100,
      buyResaleValue: 26000,
      rentDeposit: 1000,
      rentMonthlyFee: 700,
      leaseDownPayment: 2000,
      leaseMonthlyPayment: 400,
      leaseEndFee: 500,
    });

    expect(res.value.winner).toBe('a');
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});

describe('P3 Repair vs Replace Engine', () => {
  it('recommends repair when repair + upkeep beats replacement over horizon', () => {
    const res = evaluateRepairVsReplace({
      repairCost: 150,
      currentItemResaleNow: 150,
      expectedRemainingMonthsAfterRepair: 24,
      monthlyUpkeepCurrent: 15,
      newItemPrice: 1200,
      newItemLifespanMonths: 60,
      newItemMonthlyUpkeep: 10,
      newItemResaleAtEnd: 200,
      horizonMonths: 24,
    });

    expect(res.value.winner).toBe('repair');
    expect(res.value.savings).toBeGreaterThan(0);
    expect(res.warnings).toHaveLength(0);
  });

  it('warns and includes replacement gap when repaired lifespan is shorter than horizon', () => {
    const res = evaluateRepairVsReplace({
      repairCost: 500,
      currentItemResaleNow: 200,
      expectedRemainingMonthsAfterRepair: 6,
      monthlyUpkeepCurrent: 60,
      newItemPrice: 1000,
      newItemLifespanMonths: 60,
      newItemMonthlyUpkeep: 10,
      newItemResaleAtEnd: 100,
      horizonMonths: 24,
    });

    expect(res.value.winner).toBe('replace');
    expect(res.warnings.length).toBe(1);
    expect(res.value.breakEvenMonths).not.toBeNull();
  });
});

describe('P3 Monthly Bill Optimizer Engine', () => {
  it('calculates break-even months and net savings when switching is cheaper', () => {
    const res = evaluateBillOptimizer({
      currentMonthlyBill: 100,
      newMonthlyBill: 70,
      switchingFee: 30,
      earlyTerminationFee: 90,
      contractMonths: 24,
      annualRateIncreasePct: 5,
    });

    expect(res.value.worthSwitching).toBe(true);
    expect(res.value.monthlySavings).toBe(30);
    expect(res.value.breakEvenMonths).toBe(4);
    expect(res.value.netSavings).toBeGreaterThan(0);
  });

  it('warns when new bill is not lower than current bill', () => {
    const res = evaluateBillOptimizer({
      currentMonthlyBill: 60,
      newMonthlyBill: 65,
      switchingFee: 50,
      earlyTerminationFee: 0,
      contractMonths: 12,
      annualRateIncreasePct: 0,
    });

    expect(res.value.worthSwitching).toBe(false);
    expect(res.value.breakEvenMonths).toBeNull();
    expect(res.warnings.length).toBe(1);
  });
});

describe('P3 Education ROI Engine', () => {
  it('computes direct cost, opportunity cost, ROI %, and payback months', () => {
    const res = evaluateEducationRoi({
      tuitionAndFees: 12000,
      booksAndSupplies: 1000,
      programMonths: 6,
      foregoneMonthlyIncome: 2000,
      expectedMonthlySalaryIncrease: 1000,
      evaluationYears: 5,
      annualRaisePct: 3,
    });

    expect(res.value.directCost).toBe(13000);
    expect(res.value.opportunityCost).toBe(12000);
    expect(res.value.totalInvestment).toBe(25000);
    expect(res.value.paybackMonths).toBe(25);
    expect(res.value.netRoiAmount).toBeGreaterThan(0);
    expect(res.value.roiPercent).toBeGreaterThan(100);
  });

  it('warns when salary increase is zero', () => {
    const res = evaluateEducationRoi({
      tuitionAndFees: 5000,
      booksAndSupplies: 0,
      programMonths: 0,
      foregoneMonthlyIncome: 0,
      expectedMonthlySalaryIncrease: 0,
      evaluationYears: 3,
      annualRaisePct: 0,
    });

    expect(res.value.netRoiAmount).toBe(-5000);
    expect(res.value.paybackMonths).toBeNull();
    expect(res.warnings.length).toBe(1);
  });

  it('warns when payback exceeds the evaluation window', () => {
    const res = evaluateEducationRoi({
      tuitionAndFees: 20000,
      booksAndSupplies: 0,
      programMonths: 0,
      foregoneMonthlyIncome: 0,
      expectedMonthlySalaryIncrease: 250,
      evaluationYears: 3,
      annualRaisePct: 0,
    });

    expect(res.value.paybackMonths).toBe(80);
    expect(res.warnings.length).toBe(1);
  });
});
