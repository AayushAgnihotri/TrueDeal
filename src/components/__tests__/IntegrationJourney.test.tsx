/// <reference types="jest" />

import { fireEvent, render } from '@testing-library/react-native';
import React, { useState } from 'react';
import {
  applyApprovedStudioUpdate,
  isRecordStaleRelativeToContext,
} from '@/src/engine/integration';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useStudioStore } from '@/src/store/studioStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { Button } from '../Button';
import { Pill } from '../Pill';

function IntegrationHarness() {
  const { context, updateFields } = usePersonalContextStore();
  const { workspaces, createWorkspace, upsertWorkspace } = useStudioStore();
  const [studioId, setStudioId] = useState<string | null>(null);

  const studio = workspaces.find((w) => w.id === studioId);
  const stale = studio
    ? isRecordStaleRelativeToContext(studio.personalContextSyncedAt, context)
    : false;

  return (
    <ThemeProvider initialMode="light">
      <Button
        label="Setup Decision"
        onPress={() => {
          const ws = createWorkspace('Relocation', 'career');
          upsertWorkspace({
            ...ws,
            personalContextSyncedAt: context.updatedAt,
            alternatives: [
              {
                id: 'a',
                name: 'City A',
                recurringMonthlyCost: 1500,
                pros: [],
                cons: [],
                notes: '',
              },
            ],
          });
          setStudioId(ws.id);
        }}
      />
      <Button
        label="Update Context"
        onPress={() => {
          updateFields({ fixedMonthlyExpenses: 2400 });
        }}
      />
      {stale ? <Pill label="CONTEXT UPDATED" tone="accent" /> : null}
      {studio ? (
        <Button
          label="Approve Revision"
          onPress={() => {
            const next = applyApprovedStudioUpdate(
              studio,
              'recurringMonthlyCost',
              2400,
              'Approved from Context',
              'a',
            );
            upsertWorkspace({
              ...next,
              personalContextSyncedAt: context.updatedAt,
            });
          }}
        />
      ) : null}
    </ThemeProvider>
  );
}

describe('P9.5 Cross-Feature UI Integration', () => {
  it('flags stale decision after PersonalContext update and saves revision on explicit approval', async () => {
    const { getByLabelText, getByText, queryByText } = await render(
      <IntegrationHarness />,
    );

    await fireEvent.press(getByLabelText('Setup Decision'));
    expect(queryByText('CONTEXT UPDATED')).toBeNull();

    await fireEvent.press(getByLabelText('Update Context'));
    expect(getByText('CONTEXT UPDATED')).toBeTruthy();

    await fireEvent.press(getByLabelText('Approve Revision'));
    const saved = useStudioStore.getState().workspaces[0];
    expect(saved.revisions).toHaveLength(1);
    expect(saved.alternatives[0].recurringMonthlyCost).toBe(2400);
  });
});
