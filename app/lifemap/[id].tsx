import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  Copy,
  Share2,
  Trash2,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  LifeMapChart,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
} from '@/src/components';
import { formatMoney } from '@/src/engine';
import {
  contextToTwinBaseline,
  isRecordStaleRelativeToContext,
} from '@/src/engine/integration';
import {
  evaluateLifeMapPortfolio,
  exportLifeMapSummaryText,
  LifeMapDecisionStatus,
} from '@/src/engine/lifeMap';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type LifeMapTab = 'decisions' | 'trajectory' | 'collisions' | 'whatif';

const STATUS_OPTIONS: { label: string; value: LifeMapDecisionStatus }[] = [
  { label: 'Active', value: 'active' },
  { label: 'Planned', value: 'planned' },
  { label: 'Delayed', value: 'delayed' },
  { label: 'Cancel', value: 'cancelled' },
];

export default function LifeMapWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { currency, locale } = useSettingsStore();
  const {
    lifeMaps,
    upsertLifeMap,
    renameLifeMap,
    duplicateLifeMap,
    addDecisionEntry,
    updateDecisionEntry,
    removeDecisionEntry,
  } = useLifeMapStore();
  const { workspaces: studios } = useStudioStore();
  const { simulations: twins } = useTwinStore();
  const { recurringExpenses } = useRadarStore();
  const { context } = usePersonalContextStore();

  const workspace = lifeMaps.find((m) => m.id === id);
  const [tab, setTab] = useState<LifeMapTab>('decisions');
  const [selectedMonth, setSelectedMonth] = useState(12);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  const portfolio = useMemo(() => {
    if (!workspace) return null;
    return evaluateLifeMapPortfolio(workspace, {
      studios,
      twins,
      recurringExpenses,
    });
  }, [workspace, studios, twins, recurringExpenses]);

  const summaryText = useMemo(() => {
    if (!workspace || !portfolio) return '';
    return exportLifeMapSummaryText(workspace, portfolio, locale);
  }, [workspace, portfolio, locale]);

  if (!workspace || !portfolio) {
    return (
      <Screen>
        <EmptyState
          icon={<Compass size={24} color={colors.textMuted} />}
          title="LifeMap portfolio not found"
          body="Return to LifeMap to open or create a portfolio."
          actionLabel="Go to LifeMap"
          onAction={() => router.replace('/lifemap' as never)}
        />
      </Screen>
    );
  }

  const handleExport = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(summaryText);
        setShareMsg('Portfolio summary copied to clipboard.');
        return;
      }
      await Share.share({ message: summaryText, title: workspace.title });
      setShareMsg('Portfolio summary shared.');
    } catch {
      setShareMsg('Could not export summary.');
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.badges}>
          <Pill label={`${workspace.horizonYears}Y PORTFOLIO`} tone="accent" />
          <Pill label={workspace.currency} tone="neutral" />
          {isRecordStaleRelativeToContext(workspace.baselineSyncedAt, context) ? (
            <Pill label="CONTEXT UPDATED" tone="accent" />
          ) : null}
          <Pill
            label={`${portfolio.collisions.length} COLLISIONS`}
            tone={portfolio.collisions.length > 0 ? 'accent' : 'success'}
          />
        </View>

        <SectionHeader
          title={workspace.title}
          subtitle={portfolio.runway.summary}
        />

        <Button
          label="Sync Personal Context Baseline"
          variant="secondary"
          onPress={() =>
            upsertLifeMap({
              ...workspace,
              baseline: contextToTwinBaseline(context, workspace.baseline),
              baselineSyncedAt: context.updatedAt,
            })
          }
        />

        <SegmentedControl
          options={[
            { label: `Decisions (${workspace.entries.length})`, value: 'decisions' },
            { label: 'Trajectory', value: 'trajectory' },
            { label: `Collisions (${portfolio.collisions.length})`, value: 'collisions' },
            { label: 'What-If', value: 'whatif' },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="LifeMap section"
        />
      </View>

      {tab === 'decisions' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Add Existing Decisions
            </Text>
            <Text
              style={[
                styles.note,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              Linked decisions preserve their original Studio and Twin records.
            </Text>

            {studios.length === 0 && twins.length === 0 ? (
              <Text
                style={[
                  styles.note,
                  { color: colors.accent, fontFamily: typography.fonts.medium },
                ]}
              >
                No Decision Studio or Decision Twin records exist yet. Create
                one first to link it here.
              </Text>
            ) : (
              <View style={styles.addList}>
                {studios.map((s) => {
                  const already = workspace.entries.some(
                    (e) => e.sourceKind === 'studio' && e.sourceId === s.id,
                  );
                  return (
                    <View key={`s-${s.id}`} style={styles.addRow}>
                      <Text
                        style={[
                          styles.addName,
                          { color: colors.text, fontFamily: typography.fonts.medium },
                        ]}
                      >
                        [Studio] {s.title}
                      </Text>
                      <Button
                        label={already ? 'Added' : 'Add'}
                        variant="secondary"
                        disabled={already}
                        onPress={() =>
                          addDecisionEntry(workspace.id, {
                            sourceKind: 'studio',
                            sourceId: s.id,
                            title: s.title,
                            status: 'planned',
                            startMonth: 1,
                            currency,
                          })
                        }
                      />
                    </View>
                  );
                })}
                {twins.map((t) => {
                  const already = workspace.entries.some(
                    (e) => e.sourceKind === 'twin' && e.sourceId === t.id,
                  );
                  return (
                    <View key={`t-${t.id}`} style={styles.addRow}>
                      <Text
                        style={[
                          styles.addName,
                          { color: colors.text, fontFamily: typography.fonts.medium },
                        ]}
                      >
                        [Twin] {t.title}
                      </Text>
                      <Button
                        label={already ? 'Added' : 'Add'}
                        variant="secondary"
                        disabled={already}
                        onPress={() =>
                          addDecisionEntry(workspace.id, {
                            sourceKind: 'twin',
                            sourceId: t.id,
                            title: t.title,
                            status: 'planned',
                            startMonth: 1,
                            currency,
                          })
                        }
                      />
                    </View>
                  );
                })}
                {recurringExpenses.map((r) => {
                  const already = workspace.entries.some(
                    (e) => e.sourceKind === 'recurring' && e.sourceId === r.id,
                  );
                  return (
                    <View key={`r-${r.id}`} style={styles.addRow}>
                      <Text
                        style={[
                          styles.addName,
                          { color: colors.text, fontFamily: typography.fonts.medium },
                        ]}
                      >
                        [Recurring] {r.serviceName}
                      </Text>
                      <Button
                        label={already ? 'Added' : 'Add'}
                        variant="secondary"
                        disabled={already}
                        onPress={() =>
                          addDecisionEntry(workspace.id, {
                            sourceKind: 'recurring',
                            sourceId: r.id,
                            title: r.serviceName,
                            status: 'active',
                            startMonth: 1,
                            currency: r.currency,
                          })
                        }
                      />
                    </View>
                  );
                })}
              </View>
            )}
          </Card>

          {workspace.entries.map((entry) => (
            <Card key={entry.id} style={styles.card}>
              <View style={styles.entryHead}>
                <Pressable
                  onPress={() =>
                    router.push(
                      (entry.sourceKind === 'studio'
                        ? `/studio/${entry.sourceId}`
                        : entry.sourceKind === 'twin'
                          ? `/twin/${entry.sourceId}`
                          : '/radar') as never,
                    )
                  }
                  style={styles.entryLink}
                >
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.primary, fontFamily: typography.fonts.bold },
                    ]}
                  >
                    {entry.title}
                  </Text>
                  <ArrowUpRight size={15} color={colors.primary} />
                </Pressable>
                <Pressable
                  onPress={() => removeDecisionEntry(workspace.id, entry.id)}
                  accessibilityLabel={`Remove ${entry.title}`}
                >
                  <Trash2 size={16} color={colors.danger} />
                </Pressable>
              </View>

              <SegmentedControl
                options={STATUS_OPTIONS}
                value={entry.status}
                onChange={(status) =>
                  updateDecisionEntry(workspace.id, { ...entry, status })
                }
                accessibilityLabel={`${entry.title} status`}
              />

              <SliderField
                label="Activation Start Month"
                value={entry.startMonth}
                onChangeValue={(startMonth) =>
                  updateDecisionEntry(workspace.id, { ...entry, startMonth })
                }
                min={1}
                max={workspace.horizonYears * 12}
                step={1}
                suffix="mo"
              />
            </Card>
          ))}
        </View>
      ) : null}

      {tab === 'trajectory' ? (
        <View style={styles.body}>
          <LifeMapChart
            points={portfolio.points}
            entries={workspace.entries}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            currency={workspace.currency}
            locale={locale}
          />

          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Savings Runway
            </Text>
            <Text
              style={[
                styles.note,
                { color: colors.text, fontFamily: typography.fonts.medium },
              ]}
            >
              {portfolio.runway.summary}
            </Text>
            {portfolio.skippedDoubleCountedTitles.length > 0 ? (
              <Text
                style={[
                  styles.note,
                  { color: colors.textMuted, fontFamily: typography.fonts.regular },
                ]}
              >
                Deduplicated linked Studio records:{' '}
                {portfolio.skippedDoubleCountedTitles.join(', ')}
              </Text>
            ) : null}
            {portfolio.conflictingAssumptions.map((err) => (
              <Text
                key={err}
                style={[
                  styles.note,
                  { color: colors.accent, fontFamily: typography.fonts.medium },
                ]}
              >
                • {err}
              </Text>
            ))}
          </Card>
        </View>
      ) : null}

      {tab === 'collisions' ? (
        <View style={styles.body}>
          {portfolio.collisions.length === 0 ? (
            <EmptyState
              icon={<Compass size={24} color={colors.success} />}
              title="No collisions detected"
              body="Under the current baseline and activation dates, your included decisions do not trigger monthly deficits or same-month commitment spikes."
            />
          ) : (
            portfolio.collisions.map((c) => (
              <Card key={c.id} style={styles.card}>
                <View style={styles.entryHead}>
                  <View style={styles.warnRow}>
                    <AlertTriangle
                      size={16}
                      color={
                        c.severity === 'critical' ? colors.danger : colors.accent
                      }
                    />
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.text, fontFamily: typography.fonts.bold },
                      ]}
                    >
                      {c.title}
                    </Text>
                  </View>
                  <Pill label={`MO ${c.month}`} tone="accent" />
                </View>
                <Text
                  style={[
                    styles.note,
                    { color: colors.text, fontFamily: typography.fonts.regular },
                  ]}
                >
                  {c.explanation}
                </Text>
                <Text
                  style={[
                    styles.note,
                    { color: colors.textMuted, fontFamily: typography.fonts.regular },
                  ]}
                >
                  Contributors: {c.contributingTitles.join(', ') || 'Baseline'} ·
                  Impact: {formatMoney(c.financialImpact, workspace.currency, locale)}
                </Text>
                {c.delaySuggestion ? (
                  <Text
                    style={[
                      styles.note,
                      { color: colors.primary, fontFamily: typography.fonts.medium },
                    ]}
                  >
                    {c.delaySuggestion}
                  </Text>
                ) : null}
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'whatif' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Portfolio What-If Comparison
            </Text>
            {portfolio.scenarioComparisons.map((sc) => (
              <View
                key={sc.id}
                style={[
                  styles.scRow,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.scName,
                    { color: colors.text, fontFamily: typography.fonts.semibold },
                  ]}
                >
                  {sc.name}
                </Text>
                <Text
                  style={[
                    styles.note,
                    { color: colors.textMuted, fontFamily: typography.fonts.regular },
                  ]}
                >
                  Ending Savings:{' '}
                  {sc.endingSavingsBalance !== null
                    ? formatMoney(
                        sc.endingSavingsBalance,
                        workspace.currency,
                        locale,
                      )
                    : 'Omitted'}{' '}
                  · Avg Net/mo:{' '}
                  {sc.averageMonthlyNetCashFlow !== null
                    ? formatMoney(
                        sc.averageMonthlyNetCashFlow,
                        workspace.currency,
                        locale,
                      )
                    : 'Omitted'}{' '}
                  · Collisions: {sc.collisionCount}
                </Text>
              </View>
            ))}
          </Card>

          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Rename, Duplicate & Export
            </Text>
            <TextInput
              value={workspace.title}
              onChangeText={(title) => renameLifeMap(workspace.id, title)}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                },
              ]}
            />
            <View style={styles.actions}>
              <Button
                label="Export Summary"
                onPress={handleExport}
                icon={<Share2 size={15} color={colors.onPrimary} />}
              />
              <Button
                label="Duplicate"
                variant="secondary"
                onPress={() => {
                  const copy = duplicateLifeMap(workspace.id);
                  if (copy) router.replace(`/lifemap/${copy.id}` as never);
                }}
                icon={<Copy size={15} color={colors.text} />}
              />
            </View>
            {shareMsg ? (
              <Text
                style={[
                  styles.note,
                  { color: colors.success, fontFamily: typography.fonts.medium },
                ]}
              >
                {shareMsg}
              </Text>
            ) : null}
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  body: {
    gap: spacing[4],
  },
  card: {
    gap: spacing[3],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
  },
  note: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  addList: {
    gap: spacing[2],
  },
  addRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  addName: {
    flex: 1,
    fontSize: typography.sizes.sm,
  },
  entryHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  entryLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  warnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  scRow: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: 4,
  },
  scName: {
    fontSize: typography.sizes.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.sizes.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
