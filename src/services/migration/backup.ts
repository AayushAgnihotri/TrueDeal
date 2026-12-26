import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import { LocalMigrationSnapshot, MigrationBackupBundle } from './types';

export const MIGRATION_BACKUP_STORAGE_KEY = 'truedeal.migration.backup.v1';

export function buildBackupBundle(
  snapshot: LocalMigrationSnapshot,
): MigrationBackupBundle {
  return {
    app: 'TrueDeal',
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      history: snapshot.history,
      studios: snapshot.studios,
      twins: snapshot.twins,
      lifeMaps: snapshot.lifeMaps,
      radar: snapshot.radar,
      personalContext: snapshot.personalContext,
      recordLinks: snapshot.recordLinks,
      revisions: snapshot.revisions,
    },
  };
}

/**
 * Writes a versioned JSON backup to AsyncStorage without touching original keys,
 * then reads it back and verifies structural integrity.
 */
export async function createAndVerifyLocalBackup(
  snapshot: LocalMigrationSnapshot,
): Promise<{ verified: boolean; bundle: MigrationBackupBundle; json: string }> {
  const bundle = buildBackupBundle(snapshot);
  const json = JSON.stringify(bundle, null, 2);

  await AsyncStorage.setItem(MIGRATION_BACKUP_STORAGE_KEY, json);
  const readBack = await AsyncStorage.getItem(MIGRATION_BACKUP_STORAGE_KEY);
  if (!readBack) {
    return { verified: false, bundle, json };
  }

  try {
    const parsed = JSON.parse(readBack) as MigrationBackupBundle;
    const verified =
      parsed.app === 'TrueDeal' &&
      parsed.backupVersion === 1 &&
      parsed.data.history.length === bundle.data.history.length &&
      parsed.data.studios.length === bundle.data.studios.length &&
      parsed.data.twins.length === bundle.data.twins.length &&
      parsed.data.lifeMaps.length === bundle.data.lifeMaps.length;
    return { verified, bundle, json };
  } catch {
    return { verified: false, bundle, json };
  }
}

export async function exportMigrationBackup(json: string): Promise<boolean> {
  const filename = `truedeal-pre-migration-backup-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    return true;
  }
  try {
    await Share.share({ message: json, title: 'TrueDeal Pre-Migration Backup' });
    return true;
  } catch {
    return false;
  }
}
