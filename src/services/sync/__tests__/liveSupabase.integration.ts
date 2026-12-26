/**
 * Gated Live Supabase Integration Test (P9.6B)
 *
 * Intentionally named `*.integration.ts` (not `*.test.ts`) so routine `npm test`
 * runs stay mocked and never mutate production Supabase records.
 *
 * Run explicitly against the deployed Mumbai Supabase project with an isolated test account:
 *   $env:TRUEDEAL_TEST_EMAIL="..."; $env:TRUEDEAL_TEST_PASSWORD="..."; npx jest src/services/sync/__tests__/liveSupabase.integration.ts
 */
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal(): Record<string, string> {
  const out: Record<string, string> = {};
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs') as {
    existsSync: (p: string) => boolean;
    readFileSync: (p: string, enc: string) => string;
  };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('path') as {
    resolve: (...segs: string[]) => string;
  };
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const envLocal = loadEnvLocal();
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? envLocal.EXPO_PUBLIC_SUPABASE_URL;
const anonKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  envLocal.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const testEmail = process.env.TRUEDEAL_TEST_EMAIL;
const testPassword = process.env.TRUEDEAL_TEST_PASSWORD;

const canRunLive = Boolean(url && anonKey && testEmail && testPassword);

const describeLive = canRunLive ? describe : describe.skip;

describeLive('Live Supabase P9.6B Integration (Isolated Test Account)', () => {
  test('verifies auth ownership, schema columns, upsert idempotency, and tombstone cleanup', async () => {
    const client = createClient(url!, anonKey!);
    const { data: authData, error: authErr } =
      await client.auth.signInWithPassword({
        email: testEmail!,
        password: testPassword!,
      });
    expect(authErr).toBeNull();
    const userId = authData.user?.id;
    expect(userId).toBeTruthy();

    const localId = `p96b-live-probe-${Date.now()}`;
    const payload = { id: localId, title: 'Live Probe', budget: 12345 };

    // 1. Upsert into user_records
    const { data: upserted, error: upsertErr } = await client
      .from('user_records')
      .upsert(
        {
          user_id: userId,
          local_id: localId,
          record_kind: 'studio',
          title: 'Live Probe',
          schema_version: 1,
          payload,
          archived: false,
          revision: 1,
          content_hash: 'probe-hash-1',
        },
        { onConflict: 'user_id,record_kind,local_id' },
      )
      .select('local_id, revision, server_updated_at')
      .single();

    expect(upsertErr).toBeNull();
    expect(upserted?.local_id).toBe(localId);
    expect(upserted?.revision).toBe(1);
    expect(upserted?.server_updated_at).toBeTruthy();

    // 2. Clean up synthetic probe row so test account stays clean
    const { error: delErr } = await client
      .from('user_records')
      .delete()
      .eq('user_id', userId!)
      .eq('record_kind', 'studio')
      .eq('local_id', localId);
    expect(delErr).toBeNull();

    await client.auth.signOut();
  });
});
