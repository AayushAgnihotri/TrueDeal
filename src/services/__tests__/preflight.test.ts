/// <reference types="jest" />
import AsyncStorage from '@react-native-async-storage/async-storage';
import { runMigrationPreflight } from '@/src/services/migration';
import { LocalMigrationSnapshot } from '@/src/services/migration/types';
import { getSupabaseClient } from '@/src/services/supabase';

const mem = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (k: string) => mem.get(k) ?? null),
  setItem: jest.fn(async (k: string, v: string) => {
    mem.set(k, v);
  }),
  removeItem: jest.fn(async (k: string) => {
    mem.delete(k);
  }),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn((p: string) => `truedeal://${p}`),
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openAuthSessionAsync: jest.fn(),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

let mockSessionUserId: string | null = 'user-1';
let mockQueryError: string | null = null;

jest.mock('@/src/services/supabase', () => ({
  getSupabaseClient: jest.fn(() => ({
    auth: {
      getSession: jest.fn(async () => ({
        data: {
          session: mockSessionUserId ? { user: { id: mockSessionUserId } } : null,
        },
        error: null,
      })),
    },
    from: jest.fn(() => ({
      select: () => ({
        eq: () => ({
          limit: async () => ({
            data: mockQueryError ? null : [],
            error: mockQueryError ? { message: mockQueryError } : null,
          }),
        }),
      }),
    })),
  })),
}));

const validSnapshot: LocalMigrationSnapshot = {
  history: [],
  studios: [],
  twins: [],
  lifeMaps: [],
  radar: null,
  personalContext: null,
  userRecords: [],
  recordLinks: [],
  revisions: [],
  malformedCount: 0,
  malformedDetails: [],
  duplicateIds: [],
};

describe('runMigrationPreflight', () => {
  beforeEach(() => {
    mem.clear();
    mockSessionUserId = 'user-1';
    mockQueryError = null;
    (getSupabaseClient as jest.Mock).mockClear();
  });

  test('passes all critical checks when session, schema, backup, and local snapshot are valid', async () => {
    const report = await runMigrationPreflight({
      expectedUserId: 'user-1',
      snapshot: validSnapshot,
      backupVerified: true,
    });
    expect(report.canMigrate).toBe(true);
    expect(report.checks.every((c) => c.passed)).toBe(true);
  });

  test('blocks migration when backup is unverified or user ID mismatches', async () => {
    const unverified = await runMigrationPreflight({
      expectedUserId: 'user-1',
      snapshot: validSnapshot,
      backupVerified: false,
    });
    expect(unverified.canMigrate).toBe(false);
    expect(
      unverified.checks.find((c) => c.id === 'backup_verified')?.passed,
    ).toBe(false);

    mockSessionUserId = 'other-user';
    const mismatch = await runMigrationPreflight({
      expectedUserId: 'user-1',
      snapshot: validSnapshot,
      backupVerified: true,
    });
    expect(mismatch.canMigrate).toBe(false);
    expect(mismatch.checks.find((c) => c.id === 'user_id')?.passed).toBe(false);
  });

  test('blocks migration when remote database is unreachable or previous migration is in progress', async () => {
    mockQueryError = 'Failed to fetch';
    const offline = await runMigrationPreflight({
      expectedUserId: 'user-1',
      snapshot: validSnapshot,
      backupVerified: true,
    });
    expect(offline.canMigrate).toBe(false);
    expect(offline.checks.find((c) => c.id === 'reachable')?.passed).toBe(false);

    mockQueryError = null;
    await AsyncStorage.setItem(
      'truedeal.migration.v1',
      JSON.stringify({ userId: 'user-1', status: 'in_progress' }),
    );
    const inProg = await runMigrationPreflight({
      expectedUserId: 'user-1',
      snapshot: validSnapshot,
      backupVerified: true,
    });
    expect(inProg.canMigrate).toBe(false);
    expect(inProg.checks.find((c) => c.id === 'no_in_progress')?.passed).toBe(
      false,
    );
  });
});
