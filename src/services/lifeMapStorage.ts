import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  LifeMapWorkspace,
  lifeMapWorkspaceSchema,
} from '@/src/engine/lifeMap';

export const LIFEMAP_STORAGE_KEY = 'truedeal.lifemap.v1';
export const LIFEMAP_SCHEMA_VERSION = 1;

export function migrateLifeMapWorkspace(
  ws: LifeMapWorkspace,
): LifeMapWorkspace {
  if ((ws.schemaVersion ?? 1) >= LIFEMAP_SCHEMA_VERSION) {
    return ws;
  }
  return {
    ...ws,
    schemaVersion: LIFEMAP_SCHEMA_VERSION,
  };
}

export async function loadLifeMapWorkspaces(): Promise<LifeMapWorkspace[]> {
  try {
    const raw = await AsyncStorage.getItem(LIFEMAP_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: LifeMapWorkspace[] = [];
    for (const item of parsed) {
      const check = lifeMapWorkspaceSchema.safeParse(item);
      if (check.success) {
        valid.push(migrateLifeMapWorkspace(check.data));
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export async function saveLifeMapWorkspaces(
  workspaces: LifeMapWorkspace[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(LIFEMAP_STORAGE_KEY, JSON.stringify(workspaces));
  } catch {
    // ignore storage quota errors silently
  }
}

export function parseImportedLifeMapJson(raw: string): LifeMapWorkspace[] {
  const parsed: unknown = JSON.parse(raw);
  const candidate =
    parsed && typeof parsed === 'object' && 'lifeMaps' in parsed
      ? (parsed as { lifeMaps: unknown }).lifeMaps
      : parsed;
  const arr = z.array(z.unknown()).parse(candidate);
  const valid: LifeMapWorkspace[] = [];
  for (const item of arr) {
    const check = lifeMapWorkspaceSchema.safeParse(item);
    if (check.success) {
      valid.push(migrateLifeMapWorkspace(check.data));
    }
  }
  return valid;
}
