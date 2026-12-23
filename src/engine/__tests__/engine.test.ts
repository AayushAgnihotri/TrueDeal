/// <reference types="jest" />

import {
  buildCumulativeCostSeries,
  calculateApplianceTco,
  calculateDeviceTco,
  calculateSubscriptionTco,
  compareApplianceProducts,
  compareCostTimeThreshold,
  compareDeviceProducts,
  compareJobs,
  compareSubscriptionPlans,
  formatDurationMonths,
  formatMoney,
  round2,
} from '../index';

describe('format & validate helpers', () => {
  it('formats money safely including null and invalid currency', () => {
    expect(formatMoney(1583.33, 'USD', 'en-US')).toContain('1,583.33');
    expect(formatMoney(null)).toBe('—');
    expect(formatMoney(Number.NaN)).toBe('—');
    expect(formatMoney(100, 'INVALID_CODE', 'en-US')).toBe('INVALID_CODE 100.00');
  });

  it('formats duration in years and months', () => {
    expect(formatDurationMonths(0)).toBe('0 months');
    expect(formatDurationMonths(1)).toBe('1 month');
    expect(formatDurationMonths(12)).toBe('1 year');
    expect(formatDurationMonths(54)).toBe('4 years 6 months');
    expect(formatDurationMonths(25)).toBe('2 years 1 month');
  });

  it('handles round2 non-finite and -0', () => {
    expect(round2(Number.POSITIVE_INFINITY)).toBe(0);
    expect(Object.is(round2(-0.0001), 0)).toBe(true);
  });
});

describe('calculateDeviceTco', () => {
  it('matches blueprint worked example (57,000 total, 1,583.33/month)', () => {
    const res = calculateDeviceTco({
      purchasePrice: 65000,
      accessories: 3000,
      setupOneTime: 0,
      extendedWarranty: 0,
      monthlyRecurring: 0,
      expectedRepairs: 4000,
      ownershipYears: 3,
      resaleValue: 15000,
    });
    expect(res.value.totalCost).toBe(57000);
    expect(res.value.perMonth).toBe(1583.33);
    expect(res.value.perDay).toBe(52.05);
    expect(res.value.perUse).toBeNull();
    expect(res.value.perHourOfUse).toBeNull();
    expect(res.warnings).toHaveLength(0);
  });

  it('computes perUse and perHourOfUse when provided, and guards zero', () => {
    const res = calculateDeviceTco({
      purchasePrice: 1000,
      accessories: 0,
      setupOneTime: 0,
      extendedWarranty: 0,
      monthlyRecurring: 0,
      expectedRepairs: 0,
      ownershipYears: 1,
      resaleValue: 0,
      usesPerYear: 100,
      hoursPerDay: 2,
    });
    expect(res.value.perUse).toBe(10);
    expect(res.value.perHourOfUse).toBe(1.37);

    const zeroRes = calculateDeviceTco({
      purchasePrice: 1000,
      accessories: 0,
      setupOneTime: 0,
      extendedWarranty: 0,
      monthlyRecurring: 0,
      expectedRepairs: 0,
      ownershipYears: 1,
      resaleValue: 1500,
      usesPerYear: 0,
      hoursPerDay: 0,
    });
    expect(zeroRes.value.perUse).toBeNull();
    expect(zeroRes.value.perHourOfUse).toBeNull();
    expect(zeroRes.warnings.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects negative inputs', () => {
    expect(() =>
      calculateDeviceTco({
        purchasePrice: -100,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 0,
        expectedRepairs: 0,
        ownershipYears: 1,
        resaleValue: 0,
      }),
    ).toThrow();
  });
});

describe('calculateApplianceTco', () => {
  it('computes energy cost from watts and supports ratedKWhPerYear override', () => {
    const fromWatts = calculateApplianceTco({
      purchasePrice: 30000,
      installation: 1500,
      powerWatts: 1000,
      hoursPerDay: 4,
      daysPerYear: 365,
      tariffPerKWh: 8,
      annualMaintenance: 500,
      expectedRepairs: 1000,
      ownershipYears: 5,
      resaleValue: 3000,
    });
    expect(fromWatts.value.kWhPerYear).toBe(1460);
    expect(fromWatts.value.energyCost).toBe(58400);
    expect(fromWatts.value.totalCost).toBe(90400);

    const fromRated = calculateApplianceTco({
      purchasePrice: 1000,
      installation: 0,
      powerWatts: 0,
      hoursPerDay: 0,
      daysPerYear: 365,
      tariffPerKWh: 0.2,
      annualMaintenance: 0,
      expectedRepairs: 0,
      ownershipYears: 2,
      resaleValue: 1200,
      ratedKWhPerYear: 300,
    });
    expect(fromRated.value.kWhPerYear).toBe(300);
    expect(fromRated.value.energyCost).toBe(120);
    expect(fromRated.value.perHourOfUse).toBeNull();
    expect(fromRated.warnings.length).toBeGreaterThanOrEqual(2);
  });
});

describe('subscription engine', () => {
  it('computes 10% annual increase over 24 months: 12p + 12*1.1p', () => {
    const res = calculateSubscriptionTco({
      monthlyPrice: 100,
      durationMonths: 24,
      annualIncreasePct: 10,
      usesPerMonth: 10,
    });
    expect(res.value.totalCost).toBe(2520);
    expect(res.value.averagePerMonth).toBe(105);
    expect(res.value.costPerUse).toBe(10.5);
    expect(res.value.wastedSpend).toBe(0);
    expect(res.value.effectiveCostPerUse).toBeNull();
  });

  it('handles zero uses and monthsActuallyUsed with clamping', () => {
    const zeroUses = calculateSubscriptionTco({
      monthlyPrice: 50,
      durationMonths: 6,
      annualIncreasePct: 0,
      usesPerMonth: 0,
      monthsActuallyUsed: 2,
    });
    expect(zeroUses.value.costPerUse).toBeNull();
    expect(zeroUses.value.effectiveCostPerUse).toBeNull();
    expect(zeroUses.value.wastedSpend).toBe(200);

    const usedPartial = calculateSubscriptionTco({
      monthlyPrice: 50,
      durationMonths: 10,
      annualIncreasePct: 0,
      usesPerMonth: 5,
      monthsActuallyUsed: 4,
    });
    expect(usedPartial.value.wastedSpend).toBe(300);
    expect(usedPartial.value.effectiveCostPerUse).toBe(25);

    const clamped = calculateSubscriptionTco({
      monthlyPrice: 50,
      durationMonths: 6,
      annualIncreasePct: 0,
      usesPerMonth: 5,
      monthsActuallyUsed: 12,
    });
    expect(clamped.value.wastedSpend).toBe(0);
    expect(clamped.warnings).toHaveLength(1);
  });

  it('compares monthly vs annual plans', () => {
    const annualWins = compareSubscriptionPlans({
      monthlyPrice: 15,
      annualPrice: 120,
      months: 12,
    });
    expect(annualWins.value.breakEvenMonths).toBe(8);
    expect(annualWins.value.savingWithAnnual).toBe(60);
    expect(annualWins.value.status).toBe('annual_cheaper');

    const monthlyWins = compareSubscriptionPlans({
      monthlyPrice: 15,
      annualPrice: 120,
      months: 6,
    });
    expect(monthlyWins.value.status).toBe('monthly_cheaper');

    const equal = compareSubscriptionPlans({
      monthlyPrice: 10,
      annualPrice: 120,
      months: 12,
    });
    expect(equal.value.status).toBe('equal');

    const zeroMonthly = compareSubscriptionPlans({
      monthlyPrice: 0,
      annualPrice: 100,
      months: 12,
    });
    expect(zeroMonthly.value.breakEvenMonths).toBeNull();
    expect(zeroMonthly.warnings).toHaveLength(1);
  });
});

describe('product comparison & break-even', () => {
  it('computes break-even without mixing resale into upfront', () => {
    const res = compareDeviceProducts(
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 50,
        expectedRepairs: 0,
        ownershipYears: 3,
        resaleValue: 200,
      },
      {
        purchasePrice: 1600,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 20,
        expectedRepairs: 0,
        ownershipYears: 3,
        resaleValue: 400,
      },
    );
    expect(res.value.breakEvenStatus).toBe('crosses');
    expect(res.value.breakEvenMonths).toBe(20);
    expect(res.value.winner).toBe('b');
  });

  it('handles equal running costs and non-crossing cases', () => {
    const equalRunningA = compareDeviceProducts(
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 1500,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
    );
    expect(equalRunningA.value.breakEvenStatus).toBe('always_a');
    expect(equalRunningA.value.breakEvenMonths).toBeNull();

    const equalRunningB = compareDeviceProducts(
      {
        purchasePrice: 1500,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
    );
    expect(equalRunningB.value.breakEvenStatus).toBe('always_b');

    const tie = compareDeviceProducts(
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
    );
    expect(tie.value.breakEvenStatus).toBe('equal');
    expect(tie.value.winner).toBe('tie');

    const alwaysB = compareApplianceProducts(
      {
        purchasePrice: 2000,
        installation: 0,
        powerWatts: 1000,
        hoursPerDay: 2,
        daysPerYear: 365,
        tariffPerKWh: 1,
        annualMaintenance: 0,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 1000,
        installation: 0,
        powerWatts: 500,
        hoursPerDay: 2,
        daysPerYear: 365,
        tariffPerKWh: 1,
        annualMaintenance: 0,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
    );
    expect(alwaysB.value.breakEvenStatus).toBe('always_b');
    expect(alwaysB.value.winner).toBe('b');

    const alwaysA = compareApplianceProducts(
      {
        purchasePrice: 1000,
        installation: 0,
        powerWatts: 500,
        hoursPerDay: 2,
        daysPerYear: 365,
        tariffPerKWh: 1,
        annualMaintenance: 0,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 2000,
        installation: 0,
        powerWatts: 1000,
        hoursPerDay: 2,
        daysPerYear: 365,
        tariffPerKWh: 1,
        annualMaintenance: 0,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
    );
    expect(alwaysA.value.breakEvenStatus).toBe('always_a');
    expect(alwaysA.value.winner).toBe('a');

    const resaleFlip = compareDeviceProducts(
      {
        purchasePrice: 1000,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 0,
      },
      {
        purchasePrice: 1200,
        accessories: 0,
        setupOneTime: 0,
        extendedWarranty: 0,
        monthlyRecurring: 10,
        expectedRepairs: 0,
        ownershipYears: 2,
        resaleValue: 500,
      },
    );
    expect(resaleFlip.value.breakEvenStatus).toBe('always_b');
    expect(resaleFlip.value.winner).toBe('b');
    expect(resaleFlip.value.breakEvenMessage).toContain('resale');
  });
});

describe('job offer comparison', () => {
  const jobA = {
    monthlySalary: 90000,
    monthlyBenefitsValue: 0,
    commuteCostPerMonth: 6000,
    workHoursPerDay: 9,
    commuteHoursPerDay: 2,
    workDaysPerMonth: 22,
    otherMonthlyCosts: 0,
  };
  const jobB = {
    monthlySalary: 80000,
    monthlyBenefitsValue: 0,
    commuteCostPerMonth: 2000,
    workHoursPerDay: 8,
    commuteHoursPerDay: 0.5,
    workDaysPerMonth: 22,
    otherMonthlyCosts: 0,
  };

  it('matches blueprint worked example and resolves contradiction via time value', () => {
    const lowTimeVal = compareJobs(jobA, jobB, 50);
    expect(lowTimeVal.value.jobA.netMonthly).toBe(84000);
    expect(lowTimeVal.value.jobB.netMonthly).toBe(78000);
    expect(lowTimeVal.value.jobA.committedHours).toBe(242);
    expect(lowTimeVal.value.jobB.committedHours).toBe(187);
    expect(lowTimeVal.value.jobA.effectiveHourly).toBe(347.11);
    expect(lowTimeVal.value.jobB.effectiveHourly).toBe(417.11);
    expect(lowTimeVal.value.valueOfTimeThreshold).toBe(109.09);
    expect(lowTimeVal.value.winnerByTimeValue).toBe('a');
    expect(lowTimeVal.value.winnerByHourly).toBe('b');

    const highTimeVal = compareJobs(jobA, jobB, 200);
    expect(highTimeVal.value.winnerByTimeValue).toBe('b');
  });

  it('handles equal hours, dominance, negative net pay, and >24h validation', () => {
    const sameHours = compareJobs(
      { ...jobA, workHoursPerDay: 8, commuteHoursPerDay: 0 },
      { ...jobB, workHoursPerDay: 8, commuteHoursPerDay: 0 },
    );
    expect(sameHours.value.thresholdStatus).toBe('a_dominates');
    expect(sameHours.value.valueOfTimeThreshold).toBeNull();

    const sameHoursB = compareJobs(
      { ...jobB, workHoursPerDay: 8, commuteHoursPerDay: 0 },
      { ...jobA, workHoursPerDay: 8, commuteHoursPerDay: 0 },
    );
    expect(sameHoursB.value.thresholdStatus).toBe('b_dominates');

    const equal = compareJobs(jobA, jobA);
    expect(equal.value.thresholdStatus).toBe('equal');
    expect(equal.value.winnerByTimeValue).toBe('tie');
    expect(equal.value.winnerByHourly).toBe('tie');

    const bDominates = compareJobs(
      { ...jobB, monthlySalary: 50000, workHoursPerDay: 10 },
      { ...jobA, monthlySalary: 100000, workHoursPerDay: 7 },
    );
    expect(bDominates.value.thresholdStatus).toBe('b_dominates');

    const aDominates = compareJobs(
      { ...jobA, monthlySalary: 100000, workHoursPerDay: 7, commuteHoursPerDay: 0 },
      { ...jobB, monthlySalary: 50000, workHoursPerDay: 10, commuteHoursPerDay: 0 },
    );
    expect(aDominates.value.thresholdStatus).toBe('a_dominates');

    const negNet = compareJobs(
      { ...jobA, monthlySalary: 1000, commuteCostPerMonth: 5000 },
      { ...jobB, workDaysPerMonth: 0 },
      -10,
    );
    expect(negNet.value.jobA.netMonthly).toBe(-4000);
    expect(negNet.value.jobB.effectiveHourly).toBeNull();
    expect(negNet.warnings.length).toBeGreaterThanOrEqual(2);

    expect(() =>
      compareJobs({ ...jobA, workHoursPerDay: 20, commuteHoursPerDay: 5 }, jobB),
    ).toThrow();
  });
});

describe('sensitivity helpers', () => {
  it('builds cumulative series with resale at end only', () => {
    const series = buildCumulativeCostSeries(1000, 100, 3, 200);
    expect(series).toEqual([
      { month: 0, cost: 1000 },
      { month: 1, cost: 1100 },
      { month: 2, cost: 1200 },
      { month: 3, cost: 1100 },
    ]);
  });

  it('computes cost-time threshold across all branches', () => {
    const threshold = compareCostTimeThreshold(1000, 10, 1500, 5, 50);
    expect(threshold.value.thresholdStatus).toBe('threshold');
    expect(threshold.value.valueOfTimeThreshold).toBe(100);
    expect(threshold.value.winner).toBe('a');

    const bWins = compareCostTimeThreshold(1000, 10, 1500, 5, 150);
    expect(bWins.value.winner).toBe('b');

    const sameHoursA = compareCostTimeThreshold(100, 5, 200, 5);
    expect(sameHoursA.value.thresholdStatus).toBe('a_dominates');

    const sameHoursB = compareCostTimeThreshold(200, 5, 100, 5);
    expect(sameHoursB.value.thresholdStatus).toBe('b_dominates');

    const equal = compareCostTimeThreshold(100, 5, 100, 5, -5);
    expect(equal.value.thresholdStatus).toBe('equal');
    expect(equal.value.winner).toBe('tie');

    const aDom = compareCostTimeThreshold(100, 4, 200, 6);
    expect(aDom.value.thresholdStatus).toBe('a_dominates');

    const bDom = compareCostTimeThreshold(200, 6, 100, 4);
    expect(bDom.value.thresholdStatus).toBe('b_dominates');
  });
});
