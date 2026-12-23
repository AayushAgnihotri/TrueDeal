import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Copy, Edit2, History, Trash2 } from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { HistoryItem } from '@/src/services/storage';
import { useHistoryStore } from '@/src/store/historyStore';
import { useInputsStore } from '@/src/store/inputsStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { items, renameItem, duplicateItem, deleteItem, clearAll } =
    useHistoryStore();
  const { setActiveDraft } = useInputsStore();

  const [renamingItem, setRenamingItem] = useState<HistoryItem | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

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
        subtitle="Stored locally on this device. Tap any decision to reopen or adjust."
        action={
          items.length > 0 ? (
            <Button
              label={en.history.clearAll}
              variant="ghost"
              onPress={() => setConfirmClear(true)}
            />
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<History size={22} color={colors.textMuted} />}
          title={en.history.emptyTitle}
          body={en.history.emptyBody}
          actionLabel={en.home.exploreTemplates}
          onAction={() => router.push('/')}
        />
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <Card
              key={item.id}
              onPress={() => openSavedItem(item)}
              accessibilityLabel={`Open ${item.title}`}
              style={styles.itemCard}
            >
              <View style={styles.itemTop}>
                <View style={styles.itemMeta}>
                  <Pill label={item.templateId} tone="primary" />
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
