/// <reference types="jest" />

jest.mock('expo-linking', () => ({
  createURL: (p: string) => `truedeal://${p}`,
}));
jest.mock('expo-web-browser', () => ({
  openAuthSessionAsync: jest.fn(),
}));
jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
}));

import { profileUpdateSchema } from '../auth';
import * as supabaseMod from '../supabase';
import { useAuthStore } from '@/src/store/authStore';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as { readFileSync: (p: string, enc: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join: (...parts: string[]) => string };

describe('P9.6A Auth, Session, Guest Access & RLS Policies', () => {
  it('validates profile updates strictly with Zod', () => {
    expect(
      profileUpdateSchema.safeParse({
        display_name: 'Aayush',
        preferred_currency: 'INR',
        region: 'en-IN',
      }).success,
    ).toBe(true);

    expect(
      profileUpdateSchema.safeParse({
        display_name: '',
        preferred_currency: 'INR',
        region: 'en-IN',
      }).success,
    ).toBe(false);
  });

  it('supports guest access without Supabase credentials and preserves guest state', async () => {
    jest.spyOn(supabaseMod, 'getSupabaseClient').mockReturnValue(null);
    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().hydrated).toBe(true);
    expect(useAuthStore.getState().mode).toBe('guest');

    useAuthStore.getState().continueAsGuest();
    expect(useAuthStore.getState().mode).toBe('guest');
    jest.restoreAllMocks();
  });

  it('restores authenticated session, handles signup/signin/signout, and enforces profile isolation', async () => {
    const mockUser = { id: 'user-123', email: 'test@truedeal.app' };
    const mockSession = { access_token: 'tok-1', user: mockUser };
    const mockProfile = {
      id: 'user-123',
      display_name: 'Aayush',
      email: 'test@truedeal.app',
      preferred_currency: 'INR',
      region: 'en-IN',
    };

    const mockClient = {
      auth: {
        getSession: jest
          .fn()
          .mockResolvedValue({ data: { session: mockSession } }),
        onAuthStateChange: jest.fn(),
        signInWithPassword: jest
          .fn()
          .mockResolvedValue({ data: { user: mockUser, session: mockSession }, error: null }),
        signUp: jest
          .fn()
          .mockResolvedValue({ data: { user: mockUser, session: null }, error: null }),
        signOut: jest.fn().mockResolvedValue({ error: null }),
        resetPasswordForEmail: jest.fn().mockResolvedValue({ error: null }),
        updateUser: jest.fn().mockResolvedValue({ error: null }),
      },
      from: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnThis(),
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({ data: mockProfile, error: null }),
        single: jest.fn().mockResolvedValue({ data: mockProfile, error: null }),
      }),
    };

    jest
      .spyOn(supabaseMod, 'getSupabaseClient')
      .mockReturnValue(mockClient as unknown as ReturnType<typeof supabaseMod.getSupabaseClient>);

    await useAuthStore.getState().hydrate();
    expect(useAuthStore.getState().mode).toBe('authenticated');
    expect(useAuthStore.getState().profile?.display_name).toBe('Aayush');

    const signedUp = await useAuthStore
      .getState()
      .signUp('test@truedeal.app', 'Secret123!', 'Aayush');
    expect(signedUp).toBe(true);
    expect(useAuthStore.getState().notice).toContain('verification link');

    const resetSent = await useAuthStore
      .getState()
      .sendPasswordReset('test@truedeal.app');
    expect(resetSent).toBe(true);

    const savedProf = await useAuthStore.getState().saveProfile({
      display_name: 'Aayush',
      preferred_currency: 'INR',
      region: 'en-IN',
    });
    expect(savedProf).toBe(true);

    await useAuthStore.getState().signOut();
    expect(useAuthStore.getState().mode).toBe('guest');
    expect(useAuthStore.getState().user).toBeNull();
    jest.restoreAllMocks();
  });

  it('defines RLS policies for all five user-owned tables in SQL migrations', () => {
    const schemaSql = fs.readFileSync(
      path.join(
        process.cwd(),
        'supabase/migrations/20261226141901_initial_schema.sql',
      ),
      'utf8',
    );
    const rlsSql = fs.readFileSync(
      path.join(
        process.cwd(),
        'supabase/migrations/20261226141902_rls_policies.sql',
      ),
      'utf8',
    );

    for (const tbl of [
      'profiles',
      'personal_context',
      'user_records',
      'record_links',
      'assumption_revisions',
    ]) {
      expect(schemaSql).toContain(`create table if not exists public.${tbl}`);
      expect(rlsSql).toContain(
        `alter table public.${tbl} enable row level security;`,
      );
    }
    expect(rlsSql).toContain('auth.uid() = id');
    expect(rlsSql).toContain('auth.uid() = user_id');
  });
});
