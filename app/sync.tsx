import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GitMerge,
  RefreshCw,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import {
  createAndVerifyLocalBackup,
  exportMigrationBackup,
  inspectLocalTrueDealData,
} from '@/src/services/migration';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function SyncCenterScreen() {
  const { colors } = useTheme();
  const { user } = useAuthStore();
  const {
    online,
    rolloutEnabled,
    autoSyncPaused,
    statusLabel,
    lastSyncedAt,
    lastFailedSyncAt,
    lastPulledCount,
    pendingCount,
    failedCount,
    conflictCount,
    conflicts,
    activity,
    isSynchronizing,
    syncNow,
    retryFailed,
    toggleAutoSync,
    resolveConflict,
  } = useSyncStore();

  const [manualDrafts, setManualDrafts] = useState<Record<string, string>>({});
  const [manualError, setManualError] = useState<string | null>(null);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);

  const handleExportBackup = async () => {
    const snap = await inspectLocalTrueDealData();
    const res = await createAndVerifyLocalBackup(snap);
    if (!res.verified) {
      setBackupNotice('Backup readback verification failed.');
      return;
    }
    await exportMigrationBackup(res.json);
    setBackupNotice('Local JSON backup exported.');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pill label={`SYNC STATUS · ${statusLabel.toUpperCase()}`} tone="accent" />
        <SectionHeader
          title="Sync & Conflict Resolution"
          subtitle="Review concurrent edits between devices and inspect recent synchronization activity."
        />
        <View style={styles.btnRow}>
          <Button
            label={isSynchronizing ? 'Synchronizing...' : 'Sync Now'}
            disabled={isSynchronizing}
            onPress={() => void syncNow()}
            icon={<RefreshCw size={15} color={colors.onPrimary} />}
          />
          <Button
            label="Retry Failed Changes"
            variant="secondary"
            disabled={isSynchronizing || failedCount === 0}
            onPress={() => void retryFailed()}
          />
          <Button
            label={autoSyncPaused ? 'Resume Sync' : 'Pause Sync'}
            variant="secondary"
            onPress={() => void toggleAutoSync()}
          />
          <Button
            label="Export Local Backup"
            variant="secondary"
            onPress={() => void handleExportBackup()}
            icon={<Download size={14} color={colors.text} />}
          />
        </View>
      </View>

      <Card style={styles.card}>
        <Text
          style={[
            styles.cardTitle,
            { color: colors.text, fontFamily: typography.fonts.semibold },
          ]}
        >
          Sync & Recovery Telemetry
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Account: {user?.email ?? 'Guest / Signed Out'} · Network:{' '}
          {online ? 'Online' : 'Offline'} · Gate:{' '}
          {rolloutEnabled ? 'Enabled' : 'Disabled'} · Auto-Sync:{' '}
          {autoSyncPaused ? 'Paused' : 'Active'}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Pending uploads: {pendingCount} · Last pulled: {lastPulledCount} ·
          Conflicts: {conflictCount} · Failed operations: {failedCount}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          Last successful sync: {lastSyncedAt ?? 'Never'} · Last failed sync:{' '}
          {lastFailedSyncAt ?? 'None'}
        </Text>
        {backupNotice ? (
          <Text style={[styles.meta, { color: colors.accent }]}>
            {backupNotice}
          </Text>
        ) : null}
      </Card>

      <SectionHeader
        title={`Open Conflicts (${conflicts.length})`}
        subtitle="Conflicts are never overwritten silently. Choose which version to keep or merge manually."
      />

      {conflicts.length === 0 ? (
        <Card style={styles.card}>
          <View style={styles.row}>
            <CheckCircle2 size={18} color={colors.success} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              No unresolved conflicts
            </Text>
          </View>
        </Card>
      ) : (
        conflicts.map((c) => (
          <Card key={c.id} style={styles.card}>
            <View style={styles.row}>
              <AlertTriangle size={18} color={colors.accent} />
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                [{c.recordKind.toUpperCase()}] {c.title}
              </Text>
            </View>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              Base rev {c.baseRevision} · Local rev {c.localRevision} (
              {c.localUpdatedAt.slice(0, 16)}) · Cloud rev {c.remoteRevision} (
              {c.remoteUpdatedAt.slice(0, 16)})
            </Text>
            <Text style={[styles.body, { color: colors.text }]}>
              Changed fields: {c.changedFieldsLocal.join(', ') || 'payload'}
            </Text>

            <View style={styles.btnRow}>
              <Button
                label="Keep This Device's Version"
                variant="secondary"
                onPress={() => void resolveConflict(c.id, 'keep_local')}
              />
              <Button
                label="Keep Cloud Version"
                variant="secondary"
                onPress={() => void resolveConflict(c.id, 'keep_remote')}
              />
            </View>

            <TextInput
              value={
                manualDrafts[c.id] ?? JSON.stringify(c.localPayload, null, 2)
              }
              onChangeText={(txt) =>
                setManualDrafts((s) => ({ ...s, [c.id]: txt }))
              }
              multiline
              style={[
                styles.jsonInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                },
              ]}
            />
            {manualError ? (
              <Text style={[styles.meta, { color: colors.danger }]}>
                {manualError}
              </Text>
            ) : null}
            <Button
              label="Save Manual Resolution"
              onPress={() => {
                try {
                  const parsed: unknown = JSON.parse(
                    manualDrafts[c.id] ?? JSON.stringify(c.localPayload),
                  );
                  setManualError(null);
                  void resolveConflict(c.id, 'manual', parsed);
                } catch {
                  setManualError('Invalid JSON for manual merge.');
                }
              }}
              icon={<GitMerge size={15} color={colors.onPrimary} />}
            />
          </Card>
        ))
      )}

      <SectionHeader
        title="Sync Activity"
        subtitle="Recent local-to-cloud synchronization runs"
      />
      {activity.length === 0 ? (
        <EmptyState
          icon={<RefreshCw size={22} color={colors.textMuted} />}
          title="No sync activity yet"
          body="Sign in and enable cloud sync in Settings to view sync runs here."
        />
      ) : (
        <View style={styles.list}>
          {activity.map((a) => (
            <Card key={a.id} style={styles.actCard}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: typography.fonts.semibold },
                ]}
              >
                {a.action}
              </Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {a.timestamp.slice(0, 19).replace('T', ' ')} · {a.detail}
              </Text>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  card: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
  },
  body: {
    fontSize: typography.sizes.xs,
  },
  meta: {
    fontSize: 11,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  jsonInput: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
    minHeight: 100,
    fontSize: 11,
  },
  list: {
    gap: spacing[2],
  },
  actCard: {
    gap: 2,
  },
});
