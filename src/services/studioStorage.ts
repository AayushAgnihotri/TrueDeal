import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  DecisionWorkspace,
  decisionWorkspaceSchema,
} from '@/src/engine/decisionStudio';

export const STUDIO_STORAGE_KEY = 'truedeal.studio.v1';
export const STUDIO_SCHEMA_VERSION = 1;

export async function loadStudioWorkspaces(): Promise<DecisionWorkspace[]> {
  try {
    const raw = await AsyncStorage.getItem(STUDIO_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: DecisionWorkspace[] = [];
    for (const item of parsed) {
      const check = decisionWorkspaceSchema.safeParse(item);
      if (check.success) {
        valid.push(check.data);
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export async function saveStudioWorkspaces(
  workspaces: DecisionWorkspace[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(workspaces));
  } catch {
    // ignore storage quota errors silently
  }
}

export function parseImportedStudioJson(raw: string): DecisionWorkspace[] {
  const parsed: unknown = JSON.parse(raw);
  const candidate =
    parsed && typeof parsed === 'object' && 'workspaces' in parsed
      ? (parsed as { workspaces: unknown }).workspaces
      : parsed;
  const arr = z.array(z.unknown()).parse(candidate);
  const valid: DecisionWorkspace[] = [];
  for (const item of arr) {
    const check = decisionWorkspaceSchema.safeParse(item);
    if (check.success) {
      valid.push(check.data);
    }
  }
  return valid;
}
