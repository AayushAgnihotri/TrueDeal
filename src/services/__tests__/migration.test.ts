/// <reference types="jest" />

const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn((k: string) => Promise.resolve(mockStore.get(k) ?? null)),
  setItem: jest.fn((k: string, v: string) => {
    mockStore.set(k, v);
    return Promise.resolve();
  }),
  removeItem: jest.fn((k: string) => {
    mockStore.delete(k);
    return Promise.resolve();
  }),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
  Share: { share: jest.fn() },
}));

import { buildDefaultWorkspace } from '@/src/store/studioStore';
import { buildTwinFromStudio } from '@/src/store/twinStore';
import { buildDefaultLifeMap } from '@/src/store/lifeMapStore';
import { buildDefaultRadarState } from '@/src/services/radarStorage';
import { buildEmptyPersonalContext } from '@/src/engine/integration';
import * as supabaseMod from '../supabase';
import {
  buildMigrationPreview,
  createAndVerifyLocalBackup,
  inspectLocalTrueDealData,
  runResumableMigration,
  verifyCloudMigration,
} from '../migration';

describe('P9.6B1 Safe Local Data Migration', () => {
  beforeEach(() => {
    mockStore.clear();
    jest.restoreAllMocks();
  });

  it('handles empty guest account cleanly', async () => {
    const snap = await inspectLocalTrueDealData();
    const preview = buildMigrationPreview(snap);
    expect(preview.totalRecords).toBe(0);
    expect(preview.hasPersonalContext).toBe(false);
    expect(preview.malformedCount).toBe(0);
  });

  it('inspects all stores, detects malformed & duplicate records, and verifies local backup', async () => {
    const studio = buildDefaultWorkspace('Relocation', 'career');
    studio.revisions = [
      {
        revision: 1,
        savedAt: '2026-06-01T00:00:00.000Z',
        reason: 'Updated rent',
        previousMetric: 1200,
        newMetric: 1500,
      },
    ];
    const twin = buildTwinFromStudio(studio);
    const lm = buildDefaultLifeMap('Portfolio', 'USD', 3);
    lm.entries.push({
      id: 'e1',
      sourceKind: 'studio',
      sourceId: studio.id,
      title: studio.title,
      status: 'planned',
      startMonth: 1,
      currency: 'USD',
    });
    const radar = buildDefaultRadarState();
    radar.watchlists.push({
      id: 'wl-1',
      name: 'Laptop',
      merchant: 'Amazon',
      currency: 'USD',
      targetPrice: 900,
      paused: false,
      history: [],
      createdAt: '2026-06-01T00:00:00.000Z',
      updatedAt: '2026-06-01T00:00:00.000Z',
    });
    const ctx = buildEmptyPersonalContext('USD');
    ctx.monthlyIncome = 5000;

    // Include one malformed item and one duplicate studio ID
    mockStore.set(
      'truedeal.history.v1',
      JSON.stringify([
        {
          id: 'h1',
          templateId: 'device',
          title: 'Laptop',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          optionAName: 'A',
          optionBName: 'B',
          inputs: { a: { purchasePrice: 1000 } },
          resultSnapshot: { headlineLabel: 'Cost', headlineValue: '$30' },
          engineVersion: '1.1.0',
        },
        { broken: true },
      ]),
    );
    mockStore.set('truedeal.studio.v1', JSON.stringify([studio, studio]));
    mockStore.set('truedeal.twin.v1', JSON.stringify([twin]));
    mockStore.set('truedeal.lifemap.v1', JSON.stringify([lm]));
    mockStore.set('truedeal.radar.v1', JSON.stringify(radar));
    mockStore.set('truedeal.context.v1', JSON.stringify(ctx));

    const snap = await inspectLocalTrueDealData();
    const preview = buildMigrationPreview(snap);

    expect(preview.countsByModule.history).toBe(1);
    expect(preview.countsByModule.studio).toBe(2);
    expect(preview.countsByModule.twin).toBe(1);
    expect(preview.countsByModule.lifemap).toBe(1);
    expect(preview.countsByModule.radarItems).toBe(1);
    expect(preview.hasPersonalContext).toBe(true);
    expect(preview.linkedRelationshipsCount).toBe(2); // twin->studio + lifemap->studio
    expect(preview.revisionsAndOutcomesCount).toBe(2);
    expect(preview.malformedCount).toBe(1);
    expect(preview.duplicateIds).toEqual([`studio:${studio.id}`]);

    const backup = await createAndVerifyLocalBackup(snap);
    expect(backup.verified).toBe(true);
    expect(mockStore.has('truedeal.history.v1')).toBe(true);
  });

  it('resumes after interrupted upload, prevents duplicates, verifies readback, and isolates two accounts', async () => {
    const studio = buildDefaultWorkspace('Car Decision', 'vehicle');
    mockStore.set('truedeal.studio.v1', JSON.stringify([studio]));
    const twin = buildTwinFromStudio(studio);
    mockStore.set('truedeal.twin.v1', JSON.stringify([twin]));

    const snap = await inspectLocalTrueDealData();

    // In-memory RLS-isolated cloud tables
    const cloudContext = new Map<string, Record<string, unknown>>();
    const cloudRecords: Record<string, unknown>[] = [];
    const cloudLinks: Record<string, unknown>[] = [];
    const cloudRevs: Record<string, unknown>[] = [];
    let failLinksOnce = true;

    const makeClientForUser = (activeUid: string) => ({
      from: (table: string) => ({
        upsert: jest.fn(async (rows: unknown) => {
          const arr = Array.isArray(rows) ? rows : [rows];
          if (table === 'personal_context') {
            for (const r of arr as Record<string, unknown>[]) {
              if (r.user_id !== activeUid) return { error: { message: 'RLS violation' } };
              if (!cloudContext.has(activeUid)) cloudContext.set(activeUid, r);
            }
            return { error: null };
          }
          if (table === 'user_records') {
            for (const r of arr as Record<string, unknown>[]) {
              if (r.user_id !== activeUid) return { error: { message: 'RLS violation' } };
              const exists = cloudRecords.some(
                (x) =>
                  x.user_id === activeUid &&
                  x.record_kind === r.record_kind &&
                  x.local_id === r.local_id,
              );
              if (!exists) cloudRecords.push(r);
            }
            return { error: null };
          }
          if (table === 'record_links') {
            if (failLinksOnce) {
              failLinksOnce = false;
              return { error: { message: 'Network timeout' } };
            }
            for (const r of arr as Record<string, unknown>[]) {
              if (r.user_id !== activeUid) return { error: { message: 'RLS violation' } };
              cloudLinks.push(r);
            }
            return { error: null };
          }
          if (table === 'assumption_revisions') {
            for (const r of arr as Record<string, unknown>[]) {
              cloudRevs.push(r);
            }
            return { error: null };
          }
          return { error: null };
        }),
        select: jest.fn().mockReturnValue({
          eq: jest.fn((_col: string, uid: string) => {
            const filterOwn = (list: Record<string, unknown>[]) =>
              list.filter((r) => r.user_id === activeUid && r.user_id === uid);
            if (table === 'personal_context') {
              return {
                maybeSingle: jest.fn(async () => ({
                  data: uid === activeUid ? cloudContext.get(uid) ?? null : null,
                  error: null,
                })),
              };
            }
            if (table === 'user_records') {
              return Promise.resolve({ data: filterOwn(cloudRecords), error: null });
            }
            if (table === 'record_links') {
              return Promise.resolve({ data: filterOwn(cloudLinks), error: null });
            }
            if (table === 'assumption_revisions') {
              return Promise.resolve({ data: filterOwn(cloudRevs), error: null });
            }
            return Promise.resolve({ data: [], error: null });
          }),
        }),
      }),
    });

    // User A first attempt fails on record_links -> partial
    jest
      .spyOn(supabaseMod, 'getSupabaseClient')
      .mockReturnValue(
        makeClientForUser('user-A') as unknown as ReturnType<
          typeof supabaseMod.getSupabaseClient
        >,
      );

    const firstRun = await runResumableMigration('user-A', snap);
    expect(firstRun.status).toBe('partial');
    expect(firstRun.failedKeys).toHaveLength(1);
    expect(cloudRecords).toHaveLength(2);

    // Retry / resume -> succeeds without duplicating user_records
    const retryRun = await runResumableMigration('user-A', snap);
    expect(retryRun.status).toBe('completed');
    expect(cloudRecords).toHaveLength(2);
    expect(cloudLinks).toHaveLength(1);

    // Post-upload verification for User A passes
    const verifyA = await verifyCloudMigration('user-A', snap);
    expect(verifyA.verified).toBe(true);

    // User B cannot see User A's records under RLS isolation
    jest
      .spyOn(supabaseMod, 'getSupabaseClient')
      .mockReturnValue(
        makeClientForUser('user-B') as unknown as ReturnType<
          typeof supabaseMod.getSupabaseClient
        >,
      );
    const verifyB = await verifyCloudMigration('user-B', snap);
    expect(verifyB.verified).toBe(false);
    expect(verifyB.counts.every((c) => c.cloudCount === 0)).toBe(true);
  });

  it('detects same-ID different-payload conflicts, missing records, and duplicate cloud records without leaking payloads', async () => {
    const studio = buildDefaultWorkspace('House Buy', 'housing');
    studio.alternatives[0].initialCost = 45000;
    mockStore.set('truedeal.studio.v1', JSON.stringify([studio]));

    const snap = await inspectLocalTrueDealData();

    // 1. Same ID, different payload (counts match 1===1, but payload differs!)
    const tamperedPayload = {
      ...studio,
      alternatives: [
        { ...studio.alternatives[0], initialCost: 99999 },
        ...studio.alternatives.slice(1),
      ],
    };

    const makeVerifyClient = (cloudRows: Record<string, unknown>[]) => ({
      from: (table: string) => ({
        select: jest.fn().mockReturnValue({
          eq: jest.fn(() => {
            if (table === 'personal_context') {
              return {
                maybeSingle: jest.fn(async () => ({ data: null, error: null })),
              };
            }
            if (table === 'user_records') {
              return Promise.resolve({ data: cloudRows, error: null });
            }
            return Promise.resolve({ data: [], error: null });
          }),
        }),
      }),
    });

    jest.spyOn(supabaseMod, 'getSupabaseClient').mockReturnValue(
      makeVerifyClient([
        {
          user_id: 'user-A',
          local_id: studio.id,
          record_kind: 'studio',
          title: studio.title,
          schema_version: studio.schemaVersion,
          payload: tamperedPayload,
          archived: false,
          created_at: studio.createdAt,
          updated_at: studio.updatedAt,
        },
      ]) as unknown as ReturnType<typeof supabaseMod.getSupabaseClient>,
    );

    const conflictReport = await verifyCloudMigration('user-A', snap);
    expect(conflictReport.counts[1].localCount).toBe(1);
    expect(conflictReport.counts[1].cloudCount).toBe(1);
    expect(conflictReport.verified).toBe(false);
    expect(conflictReport.mismatches).toHaveLength(1);
    expect(conflictReport.mismatches[0].module).toBe('studio');
    expect(conflictReport.mismatches[0].recordId).toBe(studio.id);
    // Ensure private financial payload numbers are never leaked in mismatch reason
    expect(conflictReport.mismatches[0].reason).not.toContain('45000');
    expect(conflictReport.mismatches[0].reason).not.toContain('99999');

    // 2. Duplicate cloud records for same ID
    jest.spyOn(supabaseMod, 'getSupabaseClient').mockReturnValue(
      makeVerifyClient([
        {
          user_id: 'user-A',
          local_id: studio.id,
          record_kind: 'studio',
          title: studio.title,
          schema_version: studio.schemaVersion,
          payload: studio,
          archived: false,
          created_at: studio.createdAt,
          updated_at: studio.updatedAt,
        },
        {
          user_id: 'user-A',
          local_id: studio.id,
          record_kind: 'studio',
          title: studio.title,
          schema_version: studio.schemaVersion,
          payload: studio,
          archived: false,
          created_at: studio.createdAt,
          updated_at: studio.updatedAt,
        },
      ]) as unknown as ReturnType<typeof supabaseMod.getSupabaseClient>,
    );

    const dupReport = await verifyCloudMigration('user-A', snap);
    expect(dupReport.verified).toBe(false);
    expect(dupReport.duplicateIds).toEqual([`studio:${studio.id}`]);
  });
});
