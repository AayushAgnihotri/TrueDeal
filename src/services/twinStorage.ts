import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import {
  TwinSimulation,
  twinSimulationSchema,
} from '@/src/engine/decisionTwin';

export const TWIN_STORAGE_KEY = 'truedeal.twin.v1';
export const TWIN_SCHEMA_VERSION = 1;

export function migrateTwinSimulation(sim: TwinSimulation): TwinSimulation {
  if ((sim.schemaVersion ?? 1) >= TWIN_SCHEMA_VERSION) {
    return sim;
  }
  return {
    ...sim,
    schemaVersion: TWIN_SCHEMA_VERSION,
  };
}

export async function loadTwinSimulations(): Promise<TwinSimulation[]> {
  try {
    const raw = await AsyncStorage.getItem(TWIN_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: TwinSimulation[] = [];
    for (const item of parsed) {
      const check = twinSimulationSchema.safeParse(item);
      if (check.success) {
        valid.push(migrateTwinSimulation(check.data));
      }
    }
    return valid;
  } catch {
    return [];
  }
}

export async function saveTwinSimulations(
  simulations: TwinSimulation[],
): Promise<void> {
  try {
    await AsyncStorage.setItem(TWIN_STORAGE_KEY, JSON.stringify(simulations));
  } catch {
    // ignore storage quota errors silently
  }
}

export function parseImportedTwinJson(raw: string): TwinSimulation[] {
  const parsed: unknown = JSON.parse(raw);
  const candidate =
    parsed && typeof parsed === 'object' && 'simulations' in parsed
      ? (parsed as { simulations: unknown }).simulations
      : parsed;
  const arr = z.array(z.unknown()).parse(candidate);
  const valid: TwinSimulation[] = [];
  for (const item of arr) {
    const check = twinSimulationSchema.safeParse(item);
    if (check.success) {
      valid.push(migrateTwinSimulation(check.data));
    }
  }
  return valid;
}
