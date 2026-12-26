import AsyncStorage from '@react-native-async-storage/async-storage';

export const SYNC_ROLLOUT_GATE_KEY = 'truedeal.sync.rollout_enabled.v1';
export const SYNC_DEBOUNCE_MS = 1500;
export const SYNC_PAGE_SIZE = 50;
export const MAX_SYNC_RETRIES = 5;
export const BASE_BACKOFF_MS = 2000;

/**
 * Rollout safety gate: cloud sync stays disabled in production unless
 * explicitly enabled via EXPO_PUBLIC_ENABLE_CLOUD_SYNC='true' or after
 * verified P9.6B1 migration completion.
 */
export async function isCloudSyncRolloutEnabled(): Promise<boolean> {
  if (process.env.EXPO_PUBLIC_ENABLE_CLOUD_SYNC === 'true') {
    return true;
  }
  try {
    const val = await AsyncStorage.getItem(SYNC_ROLLOUT_GATE_KEY);
    return val === 'true';
  } catch {
    return false;
  }
}

export async function setCloudSyncRolloutEnabled(
  enabled: boolean,
): Promise<void> {
  try {
    await AsyncStorage.setItem(SYNC_ROLLOUT_GATE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}
