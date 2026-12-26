import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Download,
  RefreshCw,
  ShieldCheck,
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
  buildMigrationPreview,
  createAndVerifyLocalBackup,
  exportMigrationBackup,
  inspectLocalTrueDealData,
  loadMigrationProgress,
  LocalMigrationSnapshot,
  MigrationPreflightReport,
  MigrationPreviewSummary,
  MigrationProgressState,
  MigrationVerificationReport,
  runMigrationPreflight,
  runResumableMigration,
  verifyCloudMigration,
} from '@/src/services/migration';
import { useAuthStore } from '@/src/store/authStore';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function MigrateToCloudScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { mode, user } = useAuthStore();

  const [snapshot, setSnapshot] = useState<LocalMigrationSnapshot | null>(null);
  const [preview, setPreview] = useState<MigrationPreviewSummary | null>(null);
  const [backupJson, setBackupJson] = useState<string | null>(null);
  const [backupVerified, setBackupVerified] = useState(false);
  const [progress, setProgress] = useState<MigrationProgressState | null>(null);
  const [preflight, setPreflight] = useState<MigrationPreflightReport | null>(
    null,
  );
  const [verification, setVerification] =
    useState<MigrationVerificationReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const refreshPreflight = async (
    snap: LocalMigrationSnapshot | null,
    isBackupVerified: boolean,
  ) => {
    if (!user) return;
    const report = await runMigrationPreflight({
      expectedUserId: user.id,
      snapshot: snap,
      backupVerified: isBackupVerified,
    });
    setPreflight(report);
  };

  useEffect(() => {
    void (async () => {
      const snap = await inspectLocalTrueDealData();
      setSnapshot(snap);
      setPreview(buildMigrationPreview(snap));
      if (user) {
        const prevProg = await loadMigrationProgress(user.id);
        setProgress(prevProg);
        const report = await runMigrationPreflight({
          expectedUserId: user.id,
          snapshot: snap,
          backupVerified: false,
        });
        setPreflight(report);
      }
    })();
  }, [user]);

  if (mode !== 'authenticated' || !user) {
    return (
      <Screen>
        <EmptyState
          icon={<CloudUpload size={24} color={colors.textMuted} />}
          title="Sign in to migrate local data"
          body="Your local records remain safe on this device. Sign in or create an account to preview and migrate them to your Supabase account."
          actionLabel="Sign In / Create Account"
          onAction={() => router.push('/auth' as never)}
        />
      </Screen>
    );
  }

  const handleBackup = async () => {
    if (!snapshot) return;
    setBusy(true);
    const res = await createAndVerifyLocalBackup(snapshot);
    setBackupJson(res.json);
    setBackupVerified(res.verified);
    await refreshPreflight(snapshot, res.verified);
    setStatusMsg(
      res.verified
        ? 'Local backup created and verified by readback.'
        : 'Backup verification failed — please retry.',
    );
    setBusy(false);
  };

  const handleMigrate = async () => {
    if (!snapshot) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      let currentBackupOk = backupVerified;
      if (!currentBackupOk) {
        const b = await createAndVerifyLocalBackup(snapshot);
        setBackupJson(b.json);
        setBackupVerified(b.verified);
        currentBackupOk = b.verified;
        if (!b.verified) {
          setStatusMsg('Backup verification failed; upload aborted.');
          await refreshPreflight(snapshot, false);
          setBusy(false);
          return;
        }
      }
      const preflightReport = await runMigrationPreflight({
        expectedUserId: user.id,
        snapshot,
        backupVerified: currentBackupOk,
      });
      setPreflight(preflightReport);
      if (!preflightReport.canMigrate) {
        setStatusMsg(
          'Migration blocked: one or more critical preflight checks failed.',
        );
        setBusy(false);
        return;
      }
      const finalProg = await runResumableMigration(
        user.id,
        snapshot,
        setProgress,
      );
      setProgress(finalProg);
      const report = await verifyCloudMigration(user.id, snapshot);
      setVerification(report);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Migration failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pill label="P9.6B1 · SAFE CLOUD MIGRATION" tone="accent" />
        <SectionHeader
          title="Migrate Local Data"
          subtitle="Preview your local TrueDeal records, create a verified backup, and upload idempotently without deleting local data."
        />
      </View>

      {preview ? (
        <Card variant="instrument" style={styles.card}>
          <Text
            style={[
              styles.cardTag,
              { color: colors.accent, fontFamily: typography.fonts.semibold },
            ]}
          >
            MIGRATION PREVIEW
          </Text>
          <Text
            style={[
              styles.bigNum,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {preview.totalRecords} Records Ready
          </Text>
          <Text style={[styles.subText, { color: colors.textMutedOnInstrument }]}>
            History: {preview.countsByModule.history} · Studio:{' '}
            {preview.countsByModule.studio} · Twin: {preview.countsByModule.twin}{' '}
            · LifeMap: {preview.countsByModule.lifemap} · Radar items:{' '}
            {preview.countsByModule.radarItems}
          </Text>
          <Text style={[styles.subText, { color: colors.textMutedOnInstrument }]}>
            Personal Context: {preview.hasPersonalContext ? 'Detected' : 'None'}{' '}
            · Links: {preview.linkedRelationshipsCount} · Revisions & Outcomes:{' '}
            {preview.revisionsAndOutcomesCount}
          </Text>
          <Text style={[styles.subText, { color: colors.textMutedOnInstrument }]}>
            Approx. size: {(preview.approximateBytes / 1024).toFixed(1)} KB ·
            Malformed skipped: {preview.malformedCount} · Duplicate IDs:{' '}
            {preview.duplicateIds.length}
          </Text>
        </Card>
      ) : null}

      <Card style={styles.card}>
        <View style={styles.row}>
          <ShieldCheck size={18} color={colors.primary} />
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Step 1: Verified Local Backup
          </Text>
        </View>
        <Text style={[styles.body, { color: colors.textMuted }]}>
          Creates a versioned JSON snapshot in local storage (verified by
          readback) while leaving all original records untouched.
        </Text>
        <View style={styles.btnRow}>
          <Button
            label={backupVerified ? 'Backup Verified' : 'Create Local Backup'}
            variant="secondary"
            disabled={busy || !snapshot}
            onPress={() => void handleBackup()}
          />
          {backupJson ? (
            <Button
              label="Export JSON"
              variant="secondary"
              onPress={() => void exportMigrationBackup(backupJson)}
              icon={<Download size={14} color={colors.text} />}
            />
          ) : null}
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.row}>
          <ShieldCheck size={18} color={colors.primary} />
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Preflight Checks ({preflight?.canMigrate ? 'Ready' : 'Action Required'})
          </Text>
        </View>
        {preflight?.checks.map((chk) => (
          <Text
            key={chk.id}
            style={[
              styles.body,
              { color: chk.passed ? colors.success : colors.danger },
            ]}
          >
            {chk.passed ? 'PASS' : chk.critical ? 'BLOCK' : 'WARN'} · {chk.label}:{' '}
            {chk.detail}
          </Text>
        ))}
        <View style={styles.btnRow}>
          <Button
            label="Re-check Prerequisites"
            variant="ghost"
            disabled={busy}
            onPress={() => void refreshPreflight(snapshot, backupVerified)}
            icon={<RefreshCw size={14} color={colors.text} />}
          />
        </View>
      </Card>

      <Card style={styles.card}>
        <View style={styles.row}>
          <CloudUpload size={18} color={colors.primary} />
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Step 2: Approve & Upload
          </Text>
        </View>
        {progress && progress.totalUnits > 0 ? (
          <Text style={[styles.body, { color: colors.text }]}>
            Status: {progress.status.toUpperCase()} · Completed{' '}
            {progress.completedKeys.length} / {progress.totalUnits} · Failed:{' '}
            {progress.failedKeys.length}
          </Text>
        ) : null}
        {statusMsg ? (
          <Text style={[styles.body, { color: colors.accent }]}>{statusMsg}</Text>
        ) : null}
        <View style={styles.btnRow}>
          <Button
            label={
              busy
                ? 'Migrating...'
                : progress?.status === 'partial'
                  ? 'Resume / Retry Failed'
                  : 'Approve & Migrate to Cloud'
            }
            disabled={
              busy ||
              !snapshot ||
              !preflight?.canMigrate ||
              (preview?.totalRecords ?? 0) === 0
            }
            onPress={() => void handleMigrate()}
            icon={
              progress?.status === 'partial' ? (
                <RefreshCw size={15} color={colors.onPrimary} />
              ) : (
                <CloudUpload size={15} color={colors.onPrimary} />
              )
            }
          />
          <Button
            label="Migrate Later"
            variant="ghost"
            onPress={() => router.back()}
          />
        </View>
      </Card>

      {verification ? (
        <Card style={styles.card}>
          <View style={styles.row}>
            {verification.verified ? (
              <CheckCircle2 size={18} color={colors.success} />
            ) : (
              <AlertTriangle size={18} color={colors.danger} />
            )}
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Post-Upload Verification:{' '}
              {verification.verified ? 'PASSED' : 'INCOMPLETE'}
            </Text>
          </View>
          {verification.counts.map((c) => (
            <Text key={c.kind} style={[styles.body, { color: colors.textMuted }]}>
              • {c.kind}: local {c.localCount} / cloud {c.cloudCount}
              {c.missingIds.length > 0
                ? ` (missing ${c.missingIds.length})`
                : ''}
            </Text>
          ))}
          <Text style={[styles.body, { color: colors.textMuted }]}>
            • Links: local {verification.linksLocal} / cloud{' '}
            {verification.linksCloud} · Revisions: local{' '}
            {verification.revisionsLocal} / cloud {verification.revisionsCloud}
          </Text>
          {verification.mismatches.length > 0 ? (
            <View style={{ gap: 4 }}>
              <Text style={[styles.body, { color: colors.danger }]}>
                Detected {verification.mismatches.length} mismatch(es):
              </Text>
              {verification.mismatches.slice(0, 8).map((m, i) => (
                <Text
                  key={`${m.module}-${m.recordId}-${i}`}
                  style={[styles.body, { color: colors.danger }]}
                >
                  • [{m.module}] {m.recordId}: {m.reason}
                </Text>
              ))}
            </View>
          ) : null}
        </Card>
      ) : null}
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
  cardTag: {
    fontSize: 11,
    letterSpacing: 1,
  },
  bigNum: {
    fontSize: typography.sizes['2xl'],
  },
  subText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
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
    lineHeight: typography.lineHeights.xs,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
