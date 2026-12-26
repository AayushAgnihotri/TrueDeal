/// <reference types="jest" />

import { render } from '@testing-library/react-native';
import React from 'react';
import { evaluateDecisionWorkspace } from '@/src/engine/decisionStudio';
import { buildDefaultWorkspace } from '@/src/store/studioStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { StudioMatrix } from '../StudioMatrix';

describe('StudioMatrix Component', () => {
  it('renders separate financial vs preference panels, trade-off banner, and missing data', async () => {
    const ws = buildDefaultWorkspace('Offer A vs B', 'career');
    ws.horizonMonths = 12;
    ws.alternatives = [
      {
        id: 'a',
        name: 'Corporate Offer',
        recurringMonthlyCost: 400,
        expectedMonthlyBenefit: 6000,
        timeHoursPerWeek: 58,
        riskLevel: 'low',
        flexibility: 'low',
        convenienceScore: 4,
        longTermBenefitScore: 7,
        pros: ['High pay'],
        cons: ['Long hours'],
        notes: '',
      },
      {
        id: 'b',
        name: 'Remote Startup',
        recurringMonthlyCost: 100,
        expectedMonthlyBenefit: 4800,
        timeHoursPerWeek: 40,
        flexibility: 'high',
        convenienceScore: 9,
        pros: ['Remote'],
        cons: [],
        notes: '',
      },
    ];
    ws.criteria = [
      { id: 'financial', label: 'Financial', weight: 10 },
      { id: 'flexibility', label: 'Flexibility', weight: 45 },
      { id: 'convenience', label: 'Convenience', weight: 35 },
      { id: 'risk', label: 'Risk', weight: 10 },
    ];

    const evaluation = evaluateDecisionWorkspace(ws);
    const { getByText, getAllByText } = await render(
      <ThemeProvider initialMode="light">
        <StudioMatrix
          evaluation={evaluation}
          currency="USD"
          locale="en-US"
        />
      </ThemeProvider>,
    );

    expect(getByText('Financial vs. Priority Trade-Off')).toBeTruthy();
    expect(getByText('Corporate Offer')).toBeTruthy();
    expect(getByText('Remote Startup')).toBeTruthy();
    expect(getByText('PRIORITY LEAD')).toBeTruthy();
    expect(getByText('LOWEST NET COST')).toBeTruthy();
    expect(getAllByText('FINANCIAL IMPACT (OBJECTIVE)').length).toBe(2);
    expect(getAllByText('WEIGHTED PREFERENCE (SUBJECTIVE)').length).toBe(2);
    expect(getByText('Missing & Uncertain Data')).toBeTruthy();
  });
});
