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
import { Download, Upload } from 'lucide-react-native';
import {
  Button,
  Card,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import {
  exportHistoryJson,
  parseImportedHistoryJson,
} from '@/src/services/storage';
import { useHistoryStore } from '@/src/store/historyStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, ThemeMode, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', locale: 'en-US' },
  { code: 'INR', name: 'Indian Rupee', locale: 'en-IN' },
  { code: 'EUR', name: 'Euro', locale: 'de-DE' },
  { code: 'GBP', name: 'British Pound', locale: 'en-GB' },
  { code: 'CAD', name: 'Canadian Dollar', locale: 'en-CA' },
  { code: 'AUD', name: 'Australian Dollar', locale: 'en-AU' },
  { code: 'JPY', name: 'Japanese Yen', locale: 'ja-JP' },
  { code: 'SGD', name: 'Singapore Dollar', locale: 'en-SG' },
  { code: 'AED', name: 'UAE Dirham', locale: 'en-AE' },
  { code: 'CHF', name: 'Swiss Franc', locale: 'de-CH' },
];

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
    theme,
    setCurrency,
    setLocale,
    setDefaultYears,
    setTheme,
  } = useSettingsStore();
  const { items, importItems } = useHistoryStore();

  const [currencyModalOpen, setCurrencyModalOpen] = useState(false);
  const [currencyQuery, setCurrencyQuery] = useState('');
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const filteredCurrencies = useMemo(() => {
    const q = currencyQuery.trim().toLowerCase();
    if (!q) return CURRENCIES;
    return CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q),
    );
  }, [currencyQuery]);

  const handleThemeChange = (next: ThemeMode) => {
    setTheme(next);
    setMode(next);
  };

  const handleExport = () => {
    const json = exportHistoryJson(items);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `truedeal-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupStatus(`Exported ${items.length} saved items.`);
    } else {
      setImportText(json);
      setBackupModalOpen(true);
      setBackupStatus('Copy your JSON backup below.');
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
                label="Import"
                onPress={handleImport}
              />
              <Button
                label={en.common.cancel}
                variant="secondary"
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
