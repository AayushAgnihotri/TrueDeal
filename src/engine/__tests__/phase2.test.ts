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
    expect(res.warnings).toHaveLength(0);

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

  it('compares renting vs buying a home with break-even', () => {
    const buyWins = compareRentVsBuy({
      monthlyRent: 2500,
      annualRentIncreasePct: 3,
      homePrice: 400000,
      downPaymentPct: 20,
      mortgageRatePct: 6,
      loanYears: 30,
      annualPropertyTax: 4000,
      annualMaintenance: 3000,
      homeAppreciationPct: 4,
      ownershipYears: 10,
    });
    expect(buyWins.value.winner).toBe('b');
    expect(buyWins.value.breakEvenMonth).not.toBeNull();
    expect(buyWins.value.rentSeries.length).toBe(121);

    const rentWins = compareRentVsBuy({
      monthlyRent: 1000,
      annualRentIncreasePct: 0,
      homePrice: 500000,
      downPaymentPct: 20,
      mortgageRatePct: 8,
      loanYears: 30,
      annualPropertyTax: 8000,
      annualMaintenance: 5000,
      homeAppreciationPct: 0,
      ownershipYears: 2,
    });
    expect(rentWins.value.winner).toBe('a');
    expect(rentWins.value.headlineMessage).toContain('Renting saves');
  });
});
