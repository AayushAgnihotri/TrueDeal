/// <reference types="jest" />

import { calculateCarTco, compareRentVsBuy } from '../index';

describe('Phase 2 calculators: Car TCO & Rent vs Buy', () => {
  it('calculates car total cost of ownership and per-distance cost', () => {
    const res = calculateCarTco({
      purchasePrice: 25000,
      annualFuelCost: 1800,
      annualInsurance: 1200,
      annualMaintenance: 800,
      annualTaxRegistration: 300,
      ownershipYears: 5,
      resaleValue: 10000,
      annualDistance: 12000,
    });
    expect(res.value.totalCost).toBe(35500);
    expect(res.value.perMonth).toBe(591.67);
    expect(res.value.perDistanceUnit).toBe(0.59);
    expect(res.value.loanInterestTotal).toBe(0);
    expect(res.warnings).toHaveLength(0);
  });

  it('models car financing APR, fractional years, and running cost inflation', () => {
    const financed = calculateCarTco({
      purchasePrice: 30000,
      annualFuelCost: 2000,
      annualInsurance: 1000,
      annualMaintenance: 500,
      annualTaxRegistration: 200,
      ownershipYears: 3.5,
      resaleValue: 15000,
      downPaymentPct: 20,
      loanAprPct: 6,
      loanYears: 5,
      annualCostInflationPct: 5,
    });
    expect(financed.value.loanInterestTotal).toBeGreaterThan(3500);
    expect(financed.value.totalCost).toBeGreaterThan(30000);

    const zeroDist = calculateCarTco({
      purchasePrice: 10000,
      annualFuelCost: 0,
      annualInsurance: 0,
      annualMaintenance: 0,
      annualTaxRegistration: 0,
      ownershipYears: 2,
      resaleValue: 12000,
      annualDistance: 0,
    });
    expect(zeroDist.value.perDistanceUnit).toBeNull();
    expect(zeroDist.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('compares renting vs buying including opportunity cost and transaction fees', () => {
    const buyWins = compareRentVsBuy({
      monthlyRent: 2800,
      annualRentIncreasePct: 3,
      homePrice: 400000,
      downPaymentPct: 20,
      mortgageRatePct: 5.5,
      loanYears: 30,
      annualPropertyTax: 4000,
      annualMaintenance: 3000,
      homeAppreciationPct: 4.5,
      ownershipYears: 15,
      downPaymentOpportunityReturnPct: 6,
      closingCostPct: 3,
      sellingCostPct: 6,
    });
    expect(buyWins.value.winner).toBe('b');
    expect(buyWins.value.downPaymentOpportunityCost).toBeGreaterThan(0);
    expect(buyWins.value.transactionCosts).toBeGreaterThan(0);
    expect(buyWins.value.rentSeries.length).toBe(181);

    const rentWins = compareRentVsBuy({
      monthlyRent: 1500,
      annualRentIncreasePct: 2,
      homePrice: 500000,
      downPaymentPct: 20,
      mortgageRatePct: 7,
      loanYears: 30,
      annualPropertyTax: 8000,
      annualMaintenance: 5000,
      homeAppreciationPct: 1,
      ownershipYears: 3,
      downPaymentOpportunityReturnPct: 7,
      closingCostPct: 3,
      sellingCostPct: 6,
    });
    expect(rentWins.value.winner).toBe('a');
    expect(rentWins.value.headlineMessage).toContain('Renting saves');
  });

  it('handles 0% mortgage, 100% down payment, loan shorter than stay, and negative appreciation', () => {
    const zeroRateCash = compareRentVsBuy({
      monthlyRent: 2000,
      annualRentIncreasePct: 0,
      homePrice: 300000,
      downPaymentPct: 100,
      mortgageRatePct: 0,
      loanYears: 10,
      annualPropertyTax: 3000,
      annualMaintenance: 2000,
      homeAppreciationPct: -2,
      ownershipYears: 12,
      downPaymentOpportunityReturnPct: 5,
      closingCostPct: 0,
      sellingCostPct: 0,
    });
    expect(zeroRateCash.value.monthlyMortgage).toBe(0);
    expect(zeroRateCash.value.remainingLoanBalance).toBe(0);
    expect(zeroRateCash.value.estimatedHomeValueAtEnd).toBeLessThan(300000);
  });
});
