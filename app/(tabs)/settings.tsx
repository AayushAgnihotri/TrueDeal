import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Download, FileUp, Upload } from 'lucide-react-native';
import {
  Button,
  Card,
  MechanicalToggle,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
} from '@/src/components';
import { SUPPORTED_CURRENCIES } from '@/src/engine';
import { en } from '@/src/i18n/en';
import {
  exportHistoryJson,
  parseImportedHistoryJson,
} from '@/src/services/storage';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, ThemeMode, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: en.settings.themeSystem, value: 'system' },
  { label: en.settings.themeLight, value: 'light' },
  { label: en.settings.themeDark, value: 'dark' },
];

export default function SettingsScreen() {
  const { setMode, colors } = useTheme();
  const router = useRouter();
  const {
    currency,
    defaultYears,
    defaultTimeValue,
    theme,
    plan,
    setCurrency,
    setLocale,
    setDefaultYears,
    setDefaultTimeValue,
    setTheme,
  } = useSettingsStore();
  const { items, importItems } = useHistoryStore();
  const { context: personalContext, updateFields: updatePersonalContext } =
    usePersonalContextStore();
  const {
    mode: authMode,
    user: authUser,
    profile: authProfile,
    loading: authLoading,
    notice: authNotice,
    error: authError,
    saveProfile,
    signOut,
  } = useAuthStore();
  const {
    online: syncOnline,
    rolloutEnabled: syncRolloutEnabled,
    autoSyncPaused,
    isSynchronizing,
    statusLabel: syncStatusLabel,
    lastSyncedAt,
    pendingCount: syncPendingCount,
    failedCount: syncFailedCount,
    conflictCount: syncConflictCount,
    syncNow,
    retryFailed,
    toggleAutoSync,
    setRolloutEnabled,
  } = useSyncStore();
  const [profileName, setProfileName] = useState(
    authProfile?.display_name ?? '',
  );
  const [profileRegion, setProfileRegion] = useState(
    authProfile?.region ?? 'en-US',
  );

  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const [currencyQuery, setCurrencyQuery] = useState('');
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const filteredCurrencies = useMemo(() => {
    const q = currencyQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_CURRENCIES;
    return SUPPORTED_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q),
    );
  }, [currencyQuery]);

  const handleThemeChange = (next: ThemeMode) => {
    setTheme(next);
    setMode(next);
  };

  const handleExport = async () => {
    const json = exportHistoryJson(items);
    const filename = `truedeal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus(`Exported ${items.length} saved items.`);
      return;
    }

    try {
      const file = new File(Paths.cache, filename);
      file.write(json);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Export TrueDeal Backup',
        });
        setBackupStatus(`Exported ${items.length} saved items.`);
      } else {
        setImportText(json);
        setBackupModalOpen(true);
        setBackupStatus('Sharing unavailable; copy your JSON backup below.');
      }
    } catch {
      setImportText(json);
      setBackupModalOpen(true);
      setBackupStatus('Could not create file; copy your JSON backup below.');
    }
  };

  const handlePickImportFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) {
        return;
      }
      const asset = res.assets[0];
      let raw = '';
      if (Platform.OS === 'web' && asset.file) {
        raw = await asset.file.text();
      } else {
        const pickedFile = new File(asset.uri);
        raw = await pickedFile.text();
      }
      const parsed = parseImportedHistoryJson(raw);
      const added = importItems(parsed);
      setBackupStatus(`Imported ${added} new item(s) from file.`);
      setBackupModalOpen(false);
    } catch (err) {
      setBackupStatus(
        err instanceof Error ? err.message : 'Failed to read backup file.',
      );
    }
  };

  const handleImport = () => {
    try {
      const parsed = parseImportedHistoryJson(importText);
      const added = importItems(parsed);
      setBackupStatus(`Imported ${added} new item(s).`);
      setImportText('');
    } catch (err) {
      setBackupStatus(
        err instanceof Error ? err.message : 'Invalid JSON backup.',
      );
    }
  };

  return (
    <Screen>
      <Pill label="CONFIGURATION" tone="neutral" />
      <View style={{ height: 8 }} />
      <SectionHeader
        title={en.settings.title}
        subtitle="Currency, theme, and local JSON backup."
      />

      <View style={styles.stack}>
        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Preferences
          </Text>
          <View style={styles.row}>
            <Text
              style={[
                styles.body,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              Currency
            </Text>
            <Button
              label={currency}
              variant="secondary"
              onPress={() => setCurrencyModalOpen(true)}
            />
          </View>
          <SliderField
            label="Default ownership years"
            value={defaultYears}
            onChangeValue={setDefaultYears}
            min={1}
            max={15}
            step={1}
            suffix="yrs"
          />
          <SliderField
            label="Personal value of 1 free hour"
            value={defaultTimeValue}
            onChangeValue={setDefaultTimeValue}
            min={0}
            max={currency === 'INR' ? 2000 : 200}
            step={currency === 'INR' ? 25 : 5}
            prefix={currency}
            helpText="Pre-fills your time valuation in Job Offer comparisons."
          />
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.appearance}
          </Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={theme}
            onChange={handleThemeChange}
            accessibilityLabel={en.settings.themeLabel}
          />
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Backup & Restore (JSON)
          </Text>
          <Text
            style={[
              styles.body,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            Data is stored locally on your device. Export a JSON backup anytime.
          </Text>
          <View style={styles.rowWrap}>
            <Button
              label="Export JSON"
              variant="secondary"
              onPress={handleExport}
              icon={<Download size={16} color={colors.text} />}
            />
            <Button
              label="Import JSON"
              variant="secondary"
              onPress={() => {
                setBackupStatus('');
                setBackupModalOpen(true);
              }}
              icon={<Upload size={16} color={colors.text} />}
            />
          </View>
          {backupStatus ? (
            <Pill label={backupStatus} tone="primary" />
          ) : null}
        </Card>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Account Profile
            </Text>
            <Pill
              label={authMode === 'authenticated' ? 'SIGNED IN' : 'GUEST MODE'}
              tone={authMode === 'authenticated' ? 'success' : 'neutral'}
            />
          </View>
          {authMode === 'authenticated' && authUser ? (
            <>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                Email: {authUser.email}
              </Text>
              <TextInput
                value={profileName || authProfile?.display_name || ''}
                onChangeText={setProfileName}
                placeholder="Display name"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                  },
                ]}
              />
              <TextInput
                value={profileRegion}
                onChangeText={setProfileRegion}
                placeholder="Region (e.g., en-IN, en-US)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                  },
                ]}
              />
              {authError ? (
                <Text style={[styles.body, { color: colors.danger }]}>
                  {authError}
                </Text>
              ) : null}
              {authNotice ? (
                <Text style={[styles.body, { color: colors.success }]}>
                  {authNotice}
                </Text>
              ) : null}
              <View style={styles.row}>
                <Button
                  label={authLoading ? 'Saving...' : 'Save Profile'}
                  disabled={authLoading}
                  onPress={async () => {
                    const ok = await saveProfile({
                      display_name:
                        profileName.trim() ||
                        authProfile?.display_name ||
                        'TrueDeal User',
                      preferred_currency: currency,
                      region: profileRegion.trim() || 'en-US',
                    });
                    if (ok) {
                      updatePersonalContext({ preferredCurrency: currency });
                    }
                  }}
                />
                <Button
                  label="Sign Out"
                  variant="secondary"
                  onPress={() => void signOut()}
                />
              </View>
              <Button
                label="Migrate Local Data to Cloud"
                variant="secondary"
                onPress={() => router.push('/migrate' as never)}
              />
            </>
          ) : (
            <>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                Using TrueDeal as Guest. All calculations and workspaces are
                saved locally on this device.
              </Text>
              <Button
                label="Sign In or Create Account"
                variant="secondary"
                onPress={() => router.push('/auth' as never)}
              />
            </>
          )}
        </Card>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Cloud Synchronization
            </Text>
            <Pill
              label={`${syncStatusLabel.replace('_', ' ').toUpperCase()} · ${syncOnline ? 'ONLINE' : 'OFFLINE'}`}
              tone={
                syncConflictCount > 0 || syncFailedCount > 0
                  ? 'accent'
                  : 'neutral'
              }
            />
          </View>
          <Text style={[styles.body, { color: colors.textMuted }]}>
            Last sync:{' '}
            {lastSyncedAt
              ? lastSyncedAt.slice(0, 19).replace('T', ' ')
              : 'Never'}{' '}
            · Pending: {syncPendingCount} · Conflicts: {syncConflictCount} ·
            Failed: {syncFailedCount}
          </Text>
          <MechanicalToggle
            label="Enable Cloud Sync (Rollout Gate)"
            value={syncRolloutEnabled}
            onChange={(v) => void setRolloutEnabled(v)}
            onLabel="ON"
            offLabel="OFF"
          />
          <MechanicalToggle
            label="Pause Automatic Sync"
            value={autoSyncPaused}
            onChange={() => void toggleAutoSync()}
            onLabel="PAUSED"
            offLabel="AUTO"
          />
          <View style={styles.row}>
            <Button
              label={isSynchronizing ? 'Syncing...' : 'Sync Now'}
              disabled={isSynchronizing || authMode !== 'authenticated'}
              onPress={() => void syncNow()}
            />
            <Button
              label="Conflicts & Activity"
              variant="secondary"
              onPress={() => router.push('/sync' as never)}
            />
          </View>
          {syncFailedCount > 0 ? (
            <Button
              label={`Retry Failed (${syncFailedCount})`}
              variant="secondary"
              onPress={() => void retryFailed()}
            />
          ) : null}
        </Card>

        <Card style={styles.card}>
          <View style={styles.row}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Shared Personal Context
            </Text>
            <Pill
              label={`Updated ${personalContext.updatedAt.slice(0, 10)}`}
              tone="neutral"
            />
          </View>
          <Text
            style={[
              styles.body,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            Optional baseline shared across Decision Twin & LifeMap. Updating
            here never silently overwrites existing saved decisions.
          </Text>
          <TextInput
            value={
              personalContext.monthlyIncome !== undefined
                ? String(personalContext.monthlyIncome)
                : ''
            }
            onChangeText={(raw) => {
              const t = raw.trim();
              updatePersonalContext({
                monthlyIncome: t === '' ? undefined : Math.max(0, Number(t) || 0),
              });
            }}
            keyboardType="numeric"
            placeholder={`Monthly income (${currency})`}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <TextInput
            value={
              personalContext.fixedMonthlyExpenses !== undefined
                ? String(personalContext.fixedMonthlyExpenses)
                : ''
            }
            onChangeText={(raw) => {
              const t = raw.trim();
              updatePersonalContext({
                fixedMonthlyExpenses:
                  t === '' ? undefined : Math.max(0, Number(t) || 0),
              });
            }}
            keyboardType="numeric"
            placeholder={`Fixed monthly expenses (${currency})`}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
          <TextInput
            value={
              personalContext.currentSavings !== undefined
                ? String(personalContext.currentSavings)
                : ''
            }
            onChangeText={(raw) => {
              const t = raw.trim();
              updatePersonalContext({
                currentSavings:
                  t === '' ? undefined : Math.max(0, Number(t) || 0),
              });
            }}
            keyboardType="numeric"
            placeholder={`Current savings (${currency})`}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          />
        </Card>

        <Card variant="instrument" style={styles.card}>
          <View style={styles.row}>
            <Text
              style={[
                styles.cardTitle,
                {
                  color: colors.textOnInstrument,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              TrueDeal Plus
            </Text>
            <Pill
              label={plan === 'plus' ? 'PLUS ACTIVE' : 'FREE PLAN'}
              tone="accent"
            />
          </View>
          <Text
            style={[
              styles.body,
              {
                color: colors.textMutedOnInstrument,
                fontFamily: typography.fonts.regular,
              },
            ]}
          >
            Unlock CSV report exports, creator share cards, and upcoming AI explanations.
          </Text>
          <Button
            label="Manage TrueDeal Plus"
            onPress={() => router.push('/plus')}
          />
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.privacyTitle}
          </Text>
          <Text
            style={[
              styles.body,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.settings.privacyBody}
          </Text>
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.aboutTitle}
          </Text>
          <View style={styles.row}>
            <Text
              style={[
                styles.body,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              {en.settings.versionLabel}
            </Text>
            <Text
              style={[
                styles.body,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              1.0.0
            </Text>
          </View>
          <Text
            style={[
              styles.disclaimer,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.app.disclaimer}
          </Text>
        </Card>

        {__DEV__ ? (
          <Button
            label={en.settings.devGalleryLink}
            variant="secondary"
            onPress={() => router.push('/dev/gallery')}
          />
        ) : null}
      </View>

      <Modal
        visible={currencyModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCurrencyModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Select Currency
            </Text>
            <TextInput
              value={currencyQuery}
              onChangeText={setCurrencyQuery}
              placeholder="Search USD, INR, EUR..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
            <ScrollView style={styles.currencyList}>
              {filteredCurrencies.map((c) => (
                <Button
                  key={c.code}
                  label={`${c.code} — ${c.name}`}
                  variant={c.code === currency ? 'primary' : 'ghost'}
                  onPress={() => {
                    setCurrency(c.code);
                    setLocale(c.locale);
                    setCurrencyModalOpen(false);
                  }}
                />
              ))}
            </ScrollView>
            <Button
              label={en.common.cancel}
              variant="secondary"
              onPress={() => setCurrencyModalOpen(false)}
            />
          </Card>
        </View>
      </Modal>

      <Modal
        visible={backupModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBackupModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Import / Export JSON
            </Text>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              multiline
              placeholder="Paste TrueDeal JSON backup here..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.textArea,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
            {backupStatus ? (
              <Text
                style={[
                  styles.disclaimer,
                  { color: colors.primary, fontFamily: typography.fonts.medium },
                ]}
              >
                {backupStatus}
              </Text>
            ) : null}
            <View style={styles.rowWrap}>
              <Button
                label="Pick .json File"
                variant="secondary"
                onPress={handlePickImportFile}
                icon={<FileUp size={16} color={colors.text} />}
              />
              <Button
                label="Import Pasted JSON"
                onPress={handleImport}
              />
              <Button
                label={en.common.cancel}
                variant="ghost"
                onPress={() => setBackupModalOpen(false)}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  card: {
    gap: spacing[3],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  body: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  disclaimer: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    gap: spacing[3],
    maxHeight: '80%',
  },
  input: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    fontSize: typography.sizes.sm,
  },
  textArea: {
    minHeight: 140,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    fontSize: typography.sizes.xs,
    textAlignVertical: 'top',
  },
  currencyList: {
    maxHeight: 240,
  },
});
