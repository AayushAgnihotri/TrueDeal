/// <reference types="jest" />

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { useRadarStore } from '@/src/store/radarStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { Button } from '../Button';
import { RadarPriceChart } from '../RadarPriceChart';

function RadarInteractionHarness() {
  const {
    watchlists,
    opportunities,
    addWatchlist,
    recordWatchlistPrice,
    refreshOpportunities,
    updateOpportunityStatus,
  } = useRadarStore();

  const latestWl = watchlists[0];
  const latestOpp = opportunities[0];

  return (
    <ThemeProvider initialMode="light">
      <Button
        label="Create Watchlist"
        onPress={() => {
          addWatchlist({
            name: '4K Monitor',
            merchant: 'Best Buy',
            currency: 'USD',
            targetPrice: 400,
            initialObservedPrice: 450,
          });
        }}
      />
      {latestWl ? (
        <>
          <Button
            label="Record Target Drop"
            onPress={() => {
              recordWatchlistPrice(
                latestWl.id,
                380,
                'Best Buy',
                'user_entered',
              );
              refreshOpportunities(
                { studios: [], twins: [], lifeMaps: [] },
                'en-US',
              );
            }}
          />
          <RadarPriceChart item={latestWl} locale="en-US" />
        </>
      ) : null}
      {latestOpp ? (
        <Button
          label={`Acknowledge: ${latestOpp.title}`}
          onPress={() => updateOpportunityStatus(latestOpp.id, 'resolved')}
        />
      ) : null}
    </ThemeProvider>
  );
}

describe('OpportunityRadar UI Interaction', () => {
  it('creates a watchlist, logs a price drop, renders chart, and resolves the alert', async () => {
    const { getByLabelText, getByText } = await render(
      <RadarInteractionHarness />,
    );

    await fireEvent.press(getByLabelText('Create Watchlist'));
    expect(getByText('Record Target Drop')).toBeTruthy();

    await fireEvent.press(getByLabelText('Record Target Drop'));
    expect(
      getByLabelText('Acknowledge: Target price reached for 4K Monitor'),
    ).toBeTruthy();

    await fireEvent.press(
      getByLabelText('Acknowledge: Target price reached for 4K Monitor'),
    );
    expect(useRadarStore.getState().opportunities[0].status).toBe('resolved');
  });
});
