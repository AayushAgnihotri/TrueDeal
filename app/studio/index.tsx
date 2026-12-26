import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Archive,
  Copy,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { EditorialHeader } from '@/src/design-system';
import {
  CATEGORY_FIELD_CONFIG,
  DecisionCategory,
} from '@/src/engine/decisionStudio';
import { useStudioStore } from '@/src/store/studioStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const CATEGORIES: DecisionCategory[] = [
  'career',
  'housing',
  'vehicle',
  'education',
  'technology',
  'business',
  'lifestyle',
  'custom',
];

export default function DecisionStudioHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    workspaces,
    createWorkspace,
    duplicateWorkspace,
    toggleArchiveWorkspace,
    deleteWorkspace,
  } = useStudioStore();

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<DecisionCategory>('career');
  const [filter, setFilter] = useState<'active' | 'archived'>('active');

  const visibleWorkspaces = workspaces.filter((w) =>
    filter === 'archived' ? Boolean(w.archived) : !w.archived,
  );

  const handleCreate = () => {
    const ws = createWorkspace(
      newTitle.trim() || `${CATEGORY_FIELD_CONFIG[newCategory].label} Decision`,
      newCategory,
    );
    setNewTitle('');
    router.push(`/studio/${ws.id}` as never);
  };

  return (
    <Screen>
      <EditorialHeader
        eyebrow="DECISION STUDIO · MULTI-CRITERIA LABORATORY"
        title="Decision Studio"
        subtitle="Evaluate complex life & financial trade-offs across up to 5 alternatives, custom priorities, flip points, and scenarios."
        breadcrumbs={[
          { label: 'Command Centre', href: '/app' },
          { label: 'Decision Studio' },
        ]}
      />

      {/* New Workspace Composer */}
      <Card variant="instrument" style={styles.composerCard}>
        <View style={styles.composerHeader}>
          <Layers size={18} color={colors.accent} />
          <Text
            style={[
              styles.composerTag,
              { color: colors.accent, fontFamily: typography.fonts.semibold },
            ]}
          >
            NEW DECISION WORKSPACE
          </Text>
        </View>

        <TextInput
          value={newTitle}
          onChangeText={setNewTitle}
          placeholder="Decision title (e.g., Senior Role vs Startup Offer)"
          placeholderTextColor={colors.textMutedOnInstrument}
          style={[
            styles.titleInput,
            {
              color: colors.textOnInstrument,
              borderColor: '#2E3330',
              backgroundColor: '#1E2220',
              fontFamily: typography.fonts.medium,
            },
          ]}
        />

        <View style={styles.catGrid}>
          {CATEGORIES.map((cat) => {
            const active = cat === newCategory;
            return (
              <Pressable
                key={cat}
                onPress={() => setNewCategory(cat)}
                style={[
                  styles.catChip,
                  {
                    borderColor: active ? colors.accent : '#2E3330',
                    backgroundColor: active ? colors.primary : '#1E2220',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    {
                      color: active
                        ? colors.onPrimary
                        : colors.textOnInstrument,
                      fontFamily: active
                        ? typography.fonts.semibold
                        : typography.fonts.regular,
                    },
                  ]}
                >
                  {CATEGORY_FIELD_CONFIG[cat].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Button
          label="Create Decision Workspace"
          onPress={handleCreate}
          icon={<Plus size={16} color={colors.onPrimary} />}
          fullWidth
        />
      </Card>

      {/* Filter & Saved Workspaces */}
      <View style={styles.listHeader}>
        <SectionHeader
          title="Saved Workspaces"
          subtitle={`${visibleWorkspaces.length} ${filter} decision${visibleWorkspaces.length === 1 ? '' : 's'}`}
        />
        <SegmentedControl
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Archived', value: 'archived' },
          ]}
          value={filter}
          onChange={setFilter}
          accessibilityLabel="Filter workspaces"
        />
      </View>

      {visibleWorkspaces.length === 0 ? (
        <EmptyState
          icon={<Layers size={24} color={colors.textMuted} />}
          title={
            filter === 'archived'
              ? 'No archived decisions'
              : 'No decision workspaces yet'
          }
          body="Create a workspace above to compare alternatives, priorities, flip points, and Best/Expected/Worst scenarios."
        />
      ) : (
        <View style={styles.list}>
          {visibleWorkspaces.map((ws) => (
            <Card key={ws.id} style={styles.wsCard}>
              <Pressable
                onPress={() => router.push(`/studio/${ws.id}` as never)}
                style={styles.wsMain}
              >
                <View style={styles.wsTopRow}>
                  <Pill
                    label={CATEGORY_FIELD_CONFIG[ws.category].label.toUpperCase()}
                    tone="neutral"
                  />
                  {ws.followUp && ws.followUp.status !== 'pending' ? (
                    <Pill
                      label={ws.followUp.status.toUpperCase()}
                      tone="success"
                    />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.wsTitle,
                    { color: colors.text, fontFamily: typography.fonts.bold },
                  ]}
                >
                  {ws.title}
                </Text>
                <Text
                  style={[
                    styles.wsMeta,
                    {
                      color: colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {ws.alternatives.length} alternatives · {ws.horizonMonths} mo
                  horizon
                  {ws.deadline ? ` · Due ${ws.deadline}` : ''}
                </Text>
              </Pressable>

              <View style={styles.wsActions}>
                <Button
                  label="Open"
                  variant="secondary"
                  onPress={() => router.push(`/studio/${ws.id}` as never)}
                />
                <Pressable
                  onPress={() => {
                    const copy = duplicateWorkspace(ws.id);
                    if (copy) router.push(`/studio/${copy.id}` as never);
                  }}
                  accessibilityLabel="Duplicate workspace"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Copy size={15} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => toggleArchiveWorkspace(ws.id)}
                  accessibilityLabel="Archive workspace"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Archive size={15} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => deleteWorkspace(ws.id)}
                  accessibilityLabel="Delete workspace"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  composerCard: {
    gap: spacing[3],
    marginBottom: spacing[6],
  },
  composerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  composerTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  titleInput: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.sizes.md,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  catChip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  catChipText: {
    fontSize: typography.sizes.xs,
  },
  listHeader: {
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  list: {
    gap: spacing[3],
  },
  wsCard: {
    gap: spacing[3],
  },
  wsMain: {
    gap: spacing[1],
  },
  wsTopRow: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
  },
  wsTitle: {
    fontSize: typography.sizes.lg,
  },
  wsMeta: {
    fontSize: typography.sizes.xs,
  },
  wsActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  iconBtn: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
  },
});
