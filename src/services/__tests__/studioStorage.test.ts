/// <reference types="jest" />

import { parseImportedStudioJson } from '@/src/services/studioStorage';
import { useStudioStore } from '@/src/store/studioStore';

describe('Decision Studio Store & Persistence', () => {
  it('creates, duplicates, archives, and tracks follow-up on workspaces', () => {
    const store = useStudioStore.getState();
    const ws = store.createWorkspace('Relocation Decision', 'housing');
    expect(ws.title).toBe('Relocation Decision');
    expect(ws.alternatives).toHaveLength(2);

    const dup = useStudioStore.getState().duplicateWorkspace(ws.id);
    expect(dup).not.toBeNull();
    expect(dup?.title).toBe('Relocation Decision (Copy)');

    useStudioStore.getState().toggleArchiveWorkspace(ws.id);
    const archivedWs = useStudioStore
      .getState()
      .workspaces.find((w) => w.id === ws.id);
    expect(archivedWs?.archived).toBe(true);

    useStudioStore.getState().updateStudioFollowUp(ws.id, {
      status: 'decided',
      chosenAlternativeId: ws.alternatives[0].id,
      actualCost: 1500,
      actualSavings: 400,
      journalNote: 'Moved smoothly.',
    });
    const followed = useStudioStore
      .getState()
      .workspaces.find((w) => w.id === ws.id);
    expect(followed?.followUp?.status).toBe('decided');
    expect(followed?.followUp?.actualSavings).toBe(400);

    const exported = JSON.stringify({
      workspaces: useStudioStore.getState().workspaces,
    });
    const reimported = parseImportedStudioJson(exported);
    expect(reimported.length).toBeGreaterThanOrEqual(2);
  });
});
