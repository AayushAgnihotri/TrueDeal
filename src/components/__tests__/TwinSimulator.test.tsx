/// <reference types="jest" />

import { fireEvent, render } from '@testing-library/react-native';
import React, { useState } from 'react';
import {
  compareTwinSimulation,
  ILLUSTRATIVE_BASELINE,
} from '@/src/engine/decisionTwin';
import { useTwinStore } from '@/src/store/twinStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { Button } from '../Button';
import { TwinTimelineChart } from '../TwinTimelineChart';

function TwinInteractiveHarness() {
  const { simulations, createStandalone, addEvent, updateEvent } =
    useTwinStore();
  const [simId, setSimId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(12);

  const sim = simulations.find((s) => s.id === simId);
  const comparison = sim ? compareTwinSimulation(sim) : null;

  return (
    <ThemeProvider initialMode="light">
      <Button
        label="Create Sim"
        onPress={() => {
          const created = createStandalone('Test Twin', 3, true);
          useTwinStore
            .getState()
            .updateBaseline(created.id, { ...ILLUSTRATIVE_BASELINE });
          setSimId(created.id);
        }}
      />
      {sim && comparison ? (
        <>
          <Button
            label="Add Raise Event"
            onPress={() => {
              addEvent(sim.id, {
                name: 'Promotion',
                type: 'salary_change',
                startMonth: 3,
                amount: 800,
                frequency: 'monthly',
                direction: 'inflow',
              });
            }}
          />
          {sim.events[0] ? (
            <Button
              label="Edit First Event"
              onPress={() => {
                updateEvent(sim.id, {
                  ...sim.events[0],
                  amount: 1200,
                });
              }}
            />
          ) : null}
          <TwinTimelineChart
            projections={comparison.baselineProjections}
            stressedProjections={comparison.stressedProjections}
            events={sim.events}
            granularity={sim.granularity}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            currency="USD"
            locale="en-US"
          />
        </>
      ) : null}
    </ThemeProvider>
  );
}

describe('TwinSimulator Screen Interaction', () => {
  it('creates a simulation, adds an event, edits the event, and renders projections', async () => {
    const { getByLabelText, getByText } = await render(<TwinInteractiveHarness />);

    await fireEvent.press(getByLabelText('Create Sim'));
    expect(getByText('Month 12')).toBeTruthy();
    expect(getByText('Current Path')).toBeTruthy();

    await fireEvent.press(getByLabelText('Add Raise Event'));
    expect(getByText('Edit First Event')).toBeTruthy();

    await fireEvent.press(getByLabelText('Edit First Event'));
    const updatedSim = useTwinStore.getState().simulations[0];
    expect(updatedSim.events[0].amount).toBe(1200);
  });
});
