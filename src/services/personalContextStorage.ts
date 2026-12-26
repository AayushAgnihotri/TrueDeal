import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  buildEmptyPersonalContext,
  PersonalContext,
  personalContextSchema,
} from '@/src/engine/integration';

export const CONTEXT_STORAGE_KEY = 'truedeal.context.v1';
export const CONTEXT_SCHEMA_VERSION = 1;

export function migratePersonalContext(ctx: PersonalContext): PersonalContext {
  if ((ctx.schemaVersion ?? 1) >= CONTEXT_SCHEMA_VERSION) {
    return ctx;
  }
  return {
    ...ctx,
    schemaVersion: CONTEXT_SCHEMA_VERSION,
  };
}

export async function loadPersonalContext(
  fallbackCurrency = 'USD',
): Promise<PersonalContext> {
  try {
    const raw = await AsyncStorage.getItem(CONTEXT_STORAGE_KEY);
    if (!raw) return buildEmptyPersonalContext(fallbackCurrency);
    const parsed: unknown = JSON.parse(raw);
    const check = personalContextSchema.safeParse(parsed);
    if (check.success) {
      return migratePersonalContext(check.data);
    }
    return buildEmptyPersonalContext(fallbackCurrency);
  } catch {
    return buildEmptyPersonalContext(fallbackCurrency);
  }
}

export async function savePersonalContext(
  ctx: PersonalContext,
): Promise<void> {
  try {
    await AsyncStorage.setItem(CONTEXT_STORAGE_KEY, JSON.stringify(ctx));
  } catch {
    // ignore storage quota errors silently
  }
}
