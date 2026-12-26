/// <reference types="jest" />

import { fireEvent, render } from '@testing-library/react-native';
import React, { useState } from 'react';
import { evaluateLifeMapPortfolio } from '@/src/engine/lifeMap';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { useStudioStore } from '@/src/store/studioStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { Button } from '../Button';
import { LifeMapChart } from '../LifeMapChart';

function LifeMapHarness() {
  const { createWorkspace, workspaces } = useStudioStore();
  const { lifeMaps, createLifeMap, addDecisionEntry, updateDecisionEntry } =
    useLifeMapStore();
  const [lmId, setLmId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(1);

  const lm = lifeMaps.find((m) => m.id === lmId);
  const portfolio = lm
    ? evaluateLifeMapPortfolio(lm, { studios: workspaces, twins: [] })
    : null;

  return (
    <ThemeProvider initialMode="light">
      <Button
        label="Create LifeMap"
        onPress={() => {
          const studio = createWorkspace('New Car', 'vehicle');
          const created = createLifeMap('Test Portfolio', 'USD', 3, true);
          addDecisionEntry(created.id, {
            sourceKind: 'studio',
            sourceId: studio.id,
            title: studio.title,
            status: 'planned',
            startMonth: 1,
            currency: 'USD',
          });
          setLmId(created.id);
        }}
      />
      {lm && portfolio ? (
        <>
          {lm.entries[0] ? (
            <Button
              label="Delay Entry"
              onPress={() => {
                updateDecisionEntry(lm.id, {
                  ...lm.entries[0],
                  status: 'delayed',
                  startMonth: 6,
                });
              }}
            />
          ) : null}
          <LifeMapChart
            points={portfolio.points}
            entries={lm.entries}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            currency={lm.currency}
            locale="en-US"
          />
        </>
      ) : null}
    </ThemeProvider>
  );
}

describe('LifeMapWorkspace Component Interaction', () => {
  it('creates a LifeMap, adds a decision, changes activation date, and renders trajectory', async () => {
    const { getByLabelText, getByText } = await render(<LifeMapHarness />);

    await fireEvent.press(getByLabelText('Create LifeMap'));
    expect(getByText('COMBINED PORTFOLIO TRAJECTORY')).toBeTruthy();
    expect(getByText('Delay Entry')).toBeTruthy();

    await fireEvent.press(getByLabelText('Delay Entry'));
    const updated = useLifeMapStore.getState().lifeMaps[0];
    expect(updated.entries[0].startMonth).toBe(6);
    expect(updated.entries[0].status).toBe('delayed');
  });
});
