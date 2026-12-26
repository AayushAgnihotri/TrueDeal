/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  computeBackoffMs,
  loadSyncConflicts,
  loadSyncMetadata,
  loadSyncQueue,
  resetFailedQueueItems,
  resolveConflictChoice,
  runBidirectionalSync,
  setCloudSyncRolloutEnabled,
  trackLocalMutation,
  useSyncStore,
} from '@/src/services/sync';
import { getSupabaseClient } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';

const deviceAMemory = new Map<string, string>();
const deviceBMemory = new Map<string, string>();
let activeDeviceMemory = deviceAMemory;

function switchDevice(device: 'A' | 'B') {
  activeDeviceMemory = device === 'A' ? deviceAMemory : deviceBMemory;
}

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => activeDeviceMemory.get(key) ?? null),
  setItem: jest.fn(async (key: string, value: string) => {
    activeDeviceMemory.set(key, value);
  }),
  removeItem: jest.fn(async (key: string) => {
    activeDeviceMemory.delete(key);
  }),
  multiRemove: jest.fn(async (keys: string[]) => {
    for (const k of keys) activeDeviceMemory.delete(k);
  }),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `truedeal://${path}`),
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openAuthSessionAsync: jest.fn(),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

interface MockCloudRow {
  local_id: string;
  user_id: string;
  record_kind: string;
  title?: string | null;
  schema_version: number;
  payload: unknown;
  archived: boolean;
  revision: number;
  content_hash: string;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  server_updated_at: string;
}

interface MockContextRow {
  user_id: string;
  schema_version: number;
  payload: unknown;
  revision: number;
  content_hash: string;
  updated_at: string;
  server_updated_at: string;
}

const cloudRecords = new Map<string, MockCloudRow>();
const cloudContexts = new Map<string, MockContextRow>();
let serverClock = 1000;
let failNextUserRecordPush = false;

function nextTimestamp(): string {
  serverClock += 1000;
  return new Date(1766700000000 + serverClock).toISOString();
}

function makeQueryBuilder(table: string) {
  const filters: Record<string, unknown> = {};
  let gtCursor: string | null = null;
  let limitCount = 1000;

  let rangeStart = 0;
  let rangeEnd = 999;

  const builder: Record<string, unknown> = {
    select: () => builder,
    eq: (col: string, val: unknown) => {
      filters[col] = val;
      return builder;
    },
    gt: (_col: string, val: string) => {
      gtCursor = val;
      return builder;
    },
    order: () => builder,
    range: (from: number, to: number) => {
      rangeStart = from;
      rangeEnd = to;
      return builder;
    },
    limit: (n: number) => {
      limitCount = n;
      return builder;
    },
    maybeSingle: async () => {
      if (table === 'user_records') {
        const key = `${filters.user_id}:${filters.record_kind}:${filters.local_id}`;
        const row = cloudRecords.get(key) ?? null;
        return { data: row, error: null };
      }
      if (table === 'personal_context') {
        const row = cloudContexts.get(String(filters.user_id)) ?? null;
        return { data: row, error: null };
      }
      return { data: null, error: null };
    },
    upsert: (row: Record<string, unknown>) => {
      const performUpsert = async () => {
        if (failNextUserRecordPush && table === 'user_records') {
          failNextUserRecordPush = false;
          return { data: null, error: { message: 'Simulated transient network error' } };
        }
        const now = nextTimestamp();
        if (table === 'user_records') {
          const key = `${row.user_id}:${row.record_kind}:${row.local_id}`;
          const existing = cloudRecords.get(key);
          const saved: MockCloudRow = {
            local_id: String(row.local_id),
            user_id: String(row.user_id),
            record_kind: String(row.record_kind),
            title: (row.title as string | null) ?? null,
            schema_version: Number(row.schema_version ?? 1),
            payload: row.payload,
            archived: Boolean(row.archived),
            revision: Number(row.revision ?? 1),
            content_hash: String(row.content_hash ?? ''),
            deleted_at: (row.deleted_at as string | null) ?? null,
            created_at: existing?.created_at ?? String(row.created_at ?? now),
            updated_at: String(row.updated_at ?? now),
            server_updated_at: now,
          };
          cloudRecords.set(key, saved);
          return { data: saved, error: null };
        }
        if (table === 'personal_context') {
          const saved: MockContextRow = {
            user_id: String(row.user_id),
            schema_version: Number(row.schema_version ?? 1),
            payload: row.payload,
            revision: Number(row.revision ?? 1),
            content_hash: String(row.content_hash ?? ''),
            updated_at: String(row.updated_at ?? now),
            server_updated_at: now,
          };
          cloudContexts.set(String(row.user_id), saved);
          return { data: saved, error: null };
        }
        return { data: null, error: null };
      };
      return {
        select: () => ({
          single: performUpsert,
        }),
      };
    },
    then: (resolve: (res: { data: unknown[]; error: null }) => void) => {
      if (table === 'user_records') {
        const rows = Array.from(cloudRecords.values())
          .filter((r) => (!filters.user_id || r.user_id === filters.user_id))
          .filter((r) => (!gtCursor || r.server_updated_at > gtCursor))
          .sort((a, b) => a.server_updated_at.localeCompare(b.server_updated_at))
          .slice(rangeStart, rangeEnd + 1)
          .slice(0, limitCount);
        resolve({ data: rows, error: null });
        return;
      }
      if (table === 'personal_context') {
        const rows = Array.from(cloudContexts.values())
          .filter((r) => (!filters.user_id || r.user_id === filters.user_id))
          .filter((r) => (!gtCursor || r.server_updated_at > gtCursor));
        resolve({ data: rows, error: null });
        return;
      }
      resolve({ data: [], error: null });
    },
  };

  return builder;
}

jest.mock('@/src/services/supabase', () => ({
  getSupabaseClient: jest.fn(() => ({
    from: (table: string) => makeQueryBuilder(table),
  })),
  isSupabaseConfigured: jest.fn(() => true),
}));

function resetAllMocks() {
  deviceAMemory.clear();
  deviceBMemory.clear();
  cloudRecords.clear();
  cloudContexts.clear();
  serverClock = 1000;
  failNextUserRecordPush = false;
  switchDevice('A');
  (getSupabaseClient as jest.Mock).mockClear();
}

describe('P9.6B2 Cloud Sync Engine', () => {
  beforeEach(async () => {
    resetAllMocks();
    await setCloudSyncRolloutEnabled(true);
    useAuthStore.setState({
      user: { id: 'user-1', email: 'u1@truedeal.app' } as never,
      mode: 'authenticated',
    });
    useSyncStore.setState({
      ownerId: 'user-1',
      online: true,
      autoSyncPaused: false,
      statusLabel: 'synced',
      pendingCount: 0,
      failedCount: 0,
      conflictCount: 0,
      conflicts: [],
      activity: [],
    });
  });

  test('computes exponential backoff with bounded cap and respects rollout gate', async () => {
    expect(computeBackoffMs(1)).toBe(2000);
    expect(computeBackoffMs(2)).toBe(4000);
    expect(computeBackoffMs(10)).toBe(128000);

    await setCloudSyncRolloutEnabled(false);
    const skipped = await runBidirectionalSync('user-1');
    expect(skipped.ran).toBe(false);
    expect(skipped.skippedReason).toContain('rollout gate');

    await setCloudSyncRolloutEnabled(true);
  });

  test('coalesces duplicate pending local mutations and ignores guest or remote_sync origin', async () => {
    useAuthStore.setState({ user: null, mode: 'guest' });
    const guest = await trackLocalMutation({
      recordKind: 'studio',
      localId: 'studio-1',
      title: 'Guest',
      operation: 'CREATE',
      payload: { id: 'studio-1', title: 'Guest' },
    });
    expect(guest).toBeNull();

    useAuthStore.setState({
      user: { id: 'user-1', email: 'u1@truedeal.app' } as never,
      mode: 'authenticated',
    });
    const remote = await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-1',
      title: 'Remote',
      operation: 'UPDATE',
      origin: 'remote_sync',
      payload: { id: 'studio-1', title: 'Remote' },
    });
    expect(remote).toBeNull();

    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-1',
      title: 'V1',
      operation: 'CREATE',
      payload: { id: 'studio-1', title: 'V1' },
    });
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-1',
      title: 'V2',
      operation: 'UPDATE',
      payload: { id: 'studio-1', title: 'V2' },
    });

    const queue = await loadSyncQueue('user-1');
    expect(queue).toHaveLength(1);
    expect(queue[0].operation).toBe('CREATE');
    expect(queue[0].localRevision).toBe(2);
  });

  test('Test A: Device A creates Studio decision, syncs, Device B pulls without re-enqueuing', async () => {
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-a',
      operation: 'CREATE',
      title: 'Laptop Choice',
      payload: {
        id: 'studio-a',
        title: 'Laptop Choice',
        updatedAt: '2026-12-26T10:00:00.000Z',
        alternatives: [],
      },
    });
    const resA = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(resA.pushedCount).toBe(1);

    switchDevice('B');
    const resB = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(resB.pulledCount).toBe(1);

    const bQueue = await loadSyncQueue('user-1');
    expect(bQueue).toHaveLength(0);

    const studioRaw = await AsyncStorage.getItem('truedeal.studio.v1');
    expect(studioRaw).toContain('Laptop Choice');
  });

  test('Test B: Offline edits on Device A remain queued and sync once back online', async () => {
    switchDevice('A');
    useSyncStore.getState().setOnline(false);

    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'history',
      localId: 'hist-1',
      operation: 'CREATE',
      title: 'Phone TCO',
      payload: { id: 'hist-1', title: 'Phone TCO', createdAt: '2026-12-26T10:00:00.000Z' },
    });

    await useSyncStore.getState().syncNow(true);
    expect(await loadSyncQueue('user-1')).toHaveLength(1);

    useSyncStore.getState().setOnline(true);
    const onlineSync = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(onlineSync.pushedCount).toBe(1);
    expect(await loadSyncQueue('user-1')).toHaveLength(0);
  });

  test('Test C: Concurrent edits on Device A & B trigger conflict detection and manual resolution', async () => {
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-conflict',
      operation: 'CREATE',
      title: 'Car Decision',
      payload: { id: 'studio-conflict', title: 'Car Decision', budget: 500000 },
    });
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    // Device B pulls v1
    switchDevice('B');
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    // Device A updates and pushes v2
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-conflict',
      operation: 'UPDATE',
      title: 'Car Decision',
      payload: { id: 'studio-conflict', title: 'Car Decision', budget: 550000 },
    });
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    // Device B edits offline from v1 and syncs -> conflict!
    switchDevice('B');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-conflict',
      operation: 'UPDATE',
      title: 'Car Decision',
      payload: { id: 'studio-conflict', title: 'Car Decision', budget: 600000 },
    });
    const resB = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(resB.conflictsDetected).toBe(1);

    const conflicts = await loadSyncConflicts('user-1');
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].status).toBe('open');
    expect(conflicts[0].changedFieldsLocal).toContain('budget');

    // Resolve manually with merged budget
    const resolved = await resolveConflictChoice('user-1', conflicts[0].id, 'manual', {
      id: 'studio-conflict',
      title: 'Car Decision',
      budget: 575000,
    });
    expect(resolved?.status).toBe('resolved_manual');

    const afterResolve = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(afterResolve.pushedCount).toBe(1);
    const cloudRow = cloudRecords.get('user-1:studio:studio-conflict');
    expect((cloudRow?.payload as { budget: number }).budget).toBe(575000);
  });

  test('Test D: Deletion tombstone removes record on Device B', async () => {
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'twin',
      localId: 'twin-del',
      title: 'Temp Twin',
      operation: 'CREATE',
      payload: { id: 'twin-del', title: 'Temp Twin' },
    });
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    switchDevice('B');
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(await AsyncStorage.getItem('truedeal.twin.v1')).toContain('twin-del');

    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'twin',
      localId: 'twin-del',
      title: 'Temp Twin',
      operation: 'DELETE',
      payload: { id: 'twin-del', title: 'Temp Twin' },
    });
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    switchDevice('B');
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    const bTwin = await AsyncStorage.getItem('truedeal.twin.v1');
    expect(bTwin ?? '').not.toContain('twin-del');
  });

  test('Test E & F: Account switching clears sensitive caches and isolates User 1 vs User 2', async () => {
    switchDevice('A');
    await AsyncStorage.setItem('truedeal.studio.v1', JSON.stringify([{ id: 'u1-rec' }]));
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'u1-rec',
      title: 'User 1 Private',
      operation: 'CREATE',
      payload: { id: 'u1-rec', title: 'User 1 Private' },
    });
    await runBidirectionalSync('user-1', { bypassRolloutGate: true });

    // Switch to User 2 on same device
    await useSyncStore.getState().onAccountChanged('user-2');
    expect(await AsyncStorage.getItem('truedeal.studio.v1')).toBeNull();

    const u2Pull = await runBidirectionalSync('user-2', { bypassRolloutGate: true });
    expect(u2Pull.pulledCount).toBe(0);
    expect(cloudRecords.get('user-1:studio:u1-rec')?.user_id).toBe('user-1');
  });

  test('Test G, H, I: Syncs Personal Context, LifeMap, and Opportunity Radar', async () => {
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'context',
      localId: 'personal_context',
      title: 'Personal Context',
      operation: 'UPDATE',
      payload: { preferredCurrency: 'INR', monthlyIncome: 150000 },
    });
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'lifemap',
      localId: 'lm-1',
      title: '2027 Plan',
      operation: 'CREATE',
      payload: { id: 'lm-1', name: '2027 Plan', items: [] },
    });
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'radar',
      localId: 'radar_state',
      title: 'Radar State',
      operation: 'UPDATE',
      payload: { watchlists: [], opportunities: [{ id: 'opp-1' }] },
    });

    const pushRes = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(pushRes.pushedCount).toBe(3);

    switchDevice('B');
    const pullRes = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(pullRes.pulledCount).toBe(3);
    expect(await AsyncStorage.getItem('truedeal.context.v1')).toContain('150000');
    expect(await AsyncStorage.getItem('truedeal.lifemap.v1')).toContain('2027 Plan');
    expect(await AsyncStorage.getItem('truedeal.radar.v1')).toContain('opp-1');
  });

  test('Test J: Mid-sync interruption preserves queue item and retries idempotently', async () => {
    switchDevice('A');
    await trackLocalMutation({
      ownerIdOverride: 'user-1',
      recordKind: 'studio',
      localId: 'studio-retry',
      title: 'Retry Test',
      operation: 'CREATE',
      payload: { id: 'studio-retry', title: 'Retry Test' },
    });

    failNextUserRecordPush = true;
    const firstAttempt = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(firstAttempt.failedCount).toBe(1);

    const queued = await loadSyncQueue('user-1');
    expect(queued).toHaveLength(1);
    expect(queued[0].status).toBe('failed');
    expect(queued[0].retryCount).toBe(1);

    await resetFailedQueueItems('user-1');
    const secondAttempt = await runBidirectionalSync('user-1', { bypassRolloutGate: true });
    expect(secondAttempt.pushedCount).toBe(1);
    expect(await loadSyncQueue('user-1')).toHaveLength(0);

    const meta = await loadSyncMetadata('user-1');
    expect(meta.entries['studio:studio-retry']?.lastSyncedRevision).toBe(1);
  });
});
