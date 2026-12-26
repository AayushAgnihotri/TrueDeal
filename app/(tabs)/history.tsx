import React, { useMemo, useState } from 'react';
import { Platform, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Copy, Download, Edit2, History, Pin, Trash2 } from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { formatMoney } from '@/src/engine';
import { en } from '@/src/i18n/en';
import {
  computeMoneySavedSummary,
  exportHistoryCsv,
  HistoryItem,
} from '@/src/services/storage';
import { useHistoryStore } from '@/src/store/historyStore';
import { useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { TEMPLATES } from '@/src/templates';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type HistoryFilter = 'all' | 'pinned' | 'truecost' | 'betterdeal';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { items, renameItem, togglePin, duplicateItem, deleteItem, clearAll } =
    useHistoryStore();
  const { setActiveDraft } = useInputsStore();
  const plan = useSettingsStore((s) => s.plan);
  const currency = useSettingsStore((s) => s.currency);
  const locale = useSettingsStore((s) => s.locale);
  const moneySaved = useMemo(() => computeMoneySavedSummary(items), [items]);

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [renamingItem, setRenamingItem] = useState<HistoryItem | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const handleExportCsv = async () => {
    if (plan !== 'plus') {
      router.push('/plus');
      return;
    }
    const csv = exportHistoryCsv(items);
    const filename = `truedeal-report-${new Date().toISOString().slice(0, 10)}.csv`;
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    try {
      const file = new File(Paths.cache, filename);
      file.write(csv);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export TrueDeal CSV Report',
        });
      }
    } catch {
      // ignore on unsupported environment
    }
  };

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (filter === 'pinned' && !item.pinned) return false;
      const mod = TEMPLATES[item.templateId]?.module;
      if (filter === 'truecost' && mod !== 'truecost') return false;
      if (filter === 'betterdeal' && mod !== 'betterdeal') return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.templateId.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return 0;
    });
  }, [items, filter, query]);

  const openSavedItem = (item: HistoryItem) => {
    setActiveDraft({
      templateId: item.templateId,
      optionAName: item.optionAName,
      optionBName: item.optionBName,
      optionA: item.inputs.a,
      optionB: item.inputs.b,
      valueOfTimePerHour: item.inputs.valueOfTimePerHour,
    });
    router.push(`/result/${item.id}`);
  };

  return (
    <Screen>
      <Pill label="SAVED DECISIONS" tone="neutral" />
      <View style={{ height: 8 }} />
      <SectionHeader
        title={en.history.title}
        subtitle="Stored locally on this device. Pin key decisions to keep them on Home."
        action={
          items.length > 0 ? (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                label={plan === 'plus' ? 'Export CSV' : 'CSV (Plus)'}
                variant="secondary"
                onPress={handleExportCsv}
                icon={<Download size={14} color={colors.text} />}
              />
              <Button
                label={en.history.clearAll}
                variant="ghost"
                onPress={() => setConfirmClear(true)}
              />
            </View>
          ) : undefined
        }
      />

      {items.length > 0 ? (
        <View style={styles.controlsStack}>
          <Card variant="instrument" style={styles.trackerCard}>
            <View style={styles.trackerCol}>
              <Text
                style={[
                  styles.trackerTag,
                  {
                    color: colors.accent,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              >
                MONEY SAVED TRACKER
              </Text>
              <Text
                style={[
                  styles.trackerValue,
                  {
                    color: colors.textOnInstrument,
                    fontFamily: typography.fonts.bold,
                  },
                ]}
              >
                {formatMoney(moneySaved.totalSaved, currency, locale)}
              </Text>
            </View>
            <Pill
              label={`${moneySaved.followedUpCount} / ${items.length} tracked`}
              tone="primary"
            />
          </Card>

          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search saved decisions..."
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Search saved decisions"
            style={[
              styles.searchInput,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surface,
                fontFamily: typography.fonts.regular,
              },
            ]}
          />
          <SegmentedControl
            options={[
              { label: 'All', value: 'all' },
              { label: 'Pinned', value: 'pinned' },
              { label: 'TrueCost', value: 'truecost' },
              { label: 'BetterDeal', value: 'betterdeal' },
            ]}
            value={filter}
            onChange={setFilter}
            accessibilityLabel="Filter saved decisions"
          />
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={<History size={22} color={colors.textMuted} />}
          title={en.history.emptyTitle}
          body={en.history.emptyBody}
          actionLabel={en.home.exploreTemplates}
          onAction={() => router.push('/app' as never)}
        />
      ) : visibleItems.length === 0 ? (
        <EmptyState
          icon={<History size={22} color={colors.textMuted} />}
          title="No matching decisions"
          body="Try clearing your search or switching the filter."
        />
      ) : (
        <View style={styles.list}>
          {visibleItems.map((item) => (
            <Card
              key={item.id}
              onPress={() => openSavedItem(item)}
              accessibilityLabel={`Open ${item.title}`}
              style={styles.itemCard}
            >
              <View style={styles.itemTop}>
                <View style={styles.itemMeta}>
                  <Pill label={item.templateId} tone="primary" />
                  {item.pinned ? <Pill label="Pinned" tone="accent" /> : null}
                  {item.followUp && item.followUp.status !== 'pending' ? (
                    <Pill
                      label={item.followUp.status.replace('_', ' ')}
                      tone="success"
                    />
                  ) : null}
                  <Text
                    style={[
                      styles.date,
                      {
                        color: colors.textMuted,
                        fontFamily: typography.fonts.regular,
                      },
                    ]}
                  >
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.itemActions}>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      togglePin(item.id);
                    }}
                    accessibilityLabel={
                      item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`
                    }
                    hitSlop={8}
                    style={styles.iconBtn}
                  >
                    <Pin
                      size={16}
                      color={item.pinned ? colors.accent : colors.textMuted}
                    />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      setRenamingItem(item);
                      setRenameText(item.title);
                    }}
                    accessibilityLabel={`Rename ${item.title}`}
                    hitSlop={8}
                    style={styles.iconBtn}
                  >
                    <Edit2 size={16} color={colors.textMuted} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      duplicateItem(item.id);
                    }}
                    accessibilityLabel={`Duplicate ${item.title}`}
                    hitSlop={8}
                    style={styles.iconBtn}
                  >
                    <Copy size={16} color={colors.textMuted} />
                  </Pressable>
                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      deleteItem(item.id);
                    }}
                    accessibilityLabel={`Delete ${item.title}`}
                    hitSlop={8}
                    style={styles.iconBtn}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                </View>
              </View>

              <Text
                style={[
                  styles.title,
                  { color: colors.text, fontFamily: typography.fonts.semibold },
                ]}
              >
                {item.title}
              </Text>
              <Text
                style={[
                  styles.snapshot,
                  { color: colors.primary, fontFamily: typography.fonts.bold },
                ]}
              >
                {item.resultSnapshot.headlineLabel}:{' '}
                {item.resultSnapshot.headlineValue}
              </Text>
            </Card>
          ))}
        </View>
      )}

      <Modal
        visible={renamingItem !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRenamingItem(null)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text
              style={[
                styles.modalTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Rename Calculation
            </Text>
            <TextInput
              value={renameText}
              onChangeText={setRenameText}
              accessibilityLabel="Calculation title"
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                  fontFamily: typography.fonts.medium,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <Button
                label={en.common.cancel}
                variant="secondary"
                onPress={() => setRenamingItem(null)}
              />
              <Button
                label={en.common.confirm}
                onPress={() => {
                  if (renamingItem) {
                    renameItem(renamingItem.id, renameText);
                  }
                  setRenamingItem(null);
                }}
              />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal
        visible={confirmClear}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmClear(false)}
      >
        <View style={styles.modalBackdrop}>
          <Card style={styles.modalCard}>
            <Text
              style={[
                styles.modalTitle,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              Clear all history?
            </Text>
            <Text
              style={[
                styles.modalBody,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              This permanently removes all saved calculations from this device.
            </Text>
            <View style={styles.modalActions}>
              <Button
                label={en.common.cancel}
                variant="secondary"
                onPress={() => setConfirmClear(false)}
              />
              <Button
                label={en.history.clearAll}
                variant="danger"
                onPress={() => {
                  clearAll();
                  setConfirmClear(false);
                }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  controlsStack: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  trackerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  trackerCol: {
    gap: 2,
  },
  trackerTag: {
    fontSize: 10,
    letterSpacing: 1.1,
  },
  trackerValue: {
    fontSize: typography.sizes.xl,
    fontVariant: ['tabular-nums'],
  },
  searchInput: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    fontSize: typography.sizes.sm,
  },
  list: {
    gap: spacing[3],
  },
  itemCard: {
    gap: spacing[2],
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  date: {
    fontSize: typography.sizes.xs,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  iconBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  snapshot: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    fontVariant: ['tabular-nums'],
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
    maxWidth: 400,
    gap: spacing[3],
  },
  modalTitle: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
  },
  modalBody: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  modalInput: {
    minHeight: layout.minTouchTarget,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    fontSize: typography.sizes.md,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[2],
  },
});
