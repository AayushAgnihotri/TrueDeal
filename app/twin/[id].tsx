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
  Activity,
  AlertTriangle,
  ArrowLeft,
  Copy,
  Plus,
  Share2,
  Trash2,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  MechanicalToggle,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
  TwinTimelineChart,
} from '@/src/components';
import { formatMoney } from '@/src/engine';
import {
  compareTwinSimulation,
  EventDirection,
  EventFrequency,
  exportTwinSummaryText,
  ILLUSTRATIVE_BASELINE,
  LIFE_EVENT_TYPES,
  LifeEvent,
  LifeEventType,
  TwinBaseline,
  TwinHorizonYears,
  TwinSimulation,
} from '@/src/engine/decisionTwin';
import {
  contextToTwinBaseline,
  isRecordStaleRelativeToContext,
} from '@/src/engine/integration';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { useTwinStore } from '@/src/store/twinStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type TwinTab = 'timeline' | 'baseline' | 'events' | 'stress';

function OptionalBaselineInput({
  label,
  value,
  onChange,
  suffix = '',
}: {
  label: string;
  value?: number;
  onChange: (val: number | undefined) => void;
  suffix?: string;
}) {
  const { colors } = useTheme();
  const [text, setText] = useState(value !== undefined ? String(value) : '');

  return (
    <View style={styles.fieldGroup}>
      <Text
        style={[
          styles.fieldLabel,
          { color: colors.text, fontFamily: typography.fonts.medium },
        ]}
      >
        {label} {suffix ? `(${suffix})` : ''}
      </Text>
      <TextInput
        value={text}
        onChangeText={(raw) => {
          setText(raw);
          const trimmed = raw.trim();
          if (trimmed === '') {
            onChange(undefined);
            return;
          }
          const num = Number(trimmed);
          if (Number.isFinite(num) && num >= 0) {
            onChange(num);
          }
        }}
        keyboardType="numeric"
        placeholder="Leave blank if unknown"
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.bg,
          },
        ]}
      />
    </View>
  );
}

export default function DecisionTwinSimulatorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { currency, locale } = useSettingsStore();
  const { context } = usePersonalContextStore();
  const {
    simulations,
    upsertSimulation,
    duplicateSimulation,
    addEvent,
    updateEvent,
    duplicateEvent,
    removeEvent,
    updateBaseline,
  } = useTwinStore();

  const sim = simulations.find((s) => s.id === id);
  const [tab, setTab] = useState<TwinTab>('timeline');
  const [selectedMonth, setSelectedMonth] = useState(12);
  const [shareMsg, setShareMsg] = useState<string | null>(null);

  // Event composer state
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evName, setEvName] = useState('');
  const [evType, setEvType] = useState<LifeEventType>('salary_change');
  const [evDirection, setEvDirection] = useState<EventDirection>('inflow');
  const [evFreq, setEvFreq] = useState<EventFrequency>('monthly');
  const [evMonth, setEvMonth] = useState('6');
  const [evAmount, setEvAmount] = useState('500');
  const [evDuration, setEvDuration] = useState('');

  const comparison = useMemo(() => {
    if (!sim) return null;
    return compareTwinSimulation(sim);
  }, [sim]);

  const summaryText = useMemo(() => {
    if (!sim || !comparison) return '';
    return exportTwinSummaryText(sim, comparison, currency, locale);
  }, [sim, comparison, currency, locale]);

  if (!sim || !comparison) {
    return (
      <Screen>
        <EmptyState
          icon={<Activity size={24} color={colors.textMuted} />}
          title="Simulation not found"
          body="Return to Decision Twin to create or open a future simulation."
          actionLabel="Go to Decision Twin"
          onAction={() => router.replace('/twin' as never)}
        />
      </Screen>
    );
  }

  const patchSim = (patch: Partial<TwinSimulation>) => {
    upsertSimulation({ ...sim, ...patch });
  };

  const patchBaseline = (patch: Partial<TwinBaseline>) => {
    updateBaseline(sim.id, { ...sim.baseline, ...patch });
  };

  const handleSaveEvent = () => {
    const cleanName =
      evName.trim() ||
      (LIFE_EVENT_TYPES.find((t) => t.type === evType)?.label ?? 'Life Event');
    const startMonth = Math.max(
      1,
      Math.min(sim.horizonYears * 12, Math.round(Number(evMonth) || 1)),
    );
    const amount = Math.max(0, Number(evAmount) || 0);
    const durationMonths =
      evDuration.trim() !== '' && Number(evDuration) >= 1
        ? Math.round(Number(evDuration))
        : undefined;

    if (editingEventId) {
      const existing = sim.events.find((e) => e.id === editingEventId);
      if (existing) {
        updateEvent(sim.id, {
          ...existing,
          name: cleanName,
          type: evType,
          direction: evDirection,
          frequency: evFreq,
          startMonth,
          amount,
          durationMonths,
        });
      }
      setEditingEventId(null);
    } else {
      addEvent(sim.id, {
        name: cleanName,
        type: evType,
        direction: evDirection,
        frequency: evFreq,
        startMonth,
        amount,
        durationMonths,
      });
    }
    setEvName('');
  };

  const startEditEvent = (ev: LifeEvent) => {
    setEditingEventId(ev.id);
    setEvName(ev.name);
    setEvType(ev.type);
    setEvDirection(ev.direction);
    setEvFreq(ev.frequency);
    setEvMonth(String(ev.startMonth));
    setEvAmount(String(ev.amount));
    setEvDuration(ev.durationMonths ? String(ev.durationMonths) : '');
  };

  const handleExportSummary = async () => {
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(summaryText);
        setShareMsg('Simulation summary copied to clipboard.');
        return;
      }
      await Share.share({ message: summaryText, title: sim.title });
      setShareMsg('Simulation summary shared.');
    } catch {
      setShareMsg('Could not export summary.');
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.badges}>
          <Pill label={`${sim.horizonYears}Y HORIZON`} tone="accent" />
          <Pill label={sim.granularity.toUpperCase()} tone="neutral" />
          {sim.stress.enabled ? <Pill label="STRESS ACTIVE" tone="accent" /> : null}
        </View>

        <SectionHeader
          title={sim.title}
          subtitle="Simulate monthly cash flow, savings, debt, life events, crossovers, and stress scenarios."
        />

        {sim.studioWorkspaceId ? (
          <Button
            label="Return to Studio Decision"
            variant="secondary"
            onPress={() => router.push(`/studio/${sim.studioWorkspaceId}` as never)}
            icon={<ArrowLeft size={15} color={colors.text} />}
          />
        ) : null}

        <View style={styles.controlsRow}>
          <SegmentedControl
            options={[
              { label: '1Y', value: '1' },
              { label: '3Y', value: '3' },
              { label: '5Y', value: '5' },
              { label: '10Y', value: '10' },
            ]}
            value={String(sim.horizonYears)}
            onChange={(v) =>
              patchSim({ horizonYears: Number(v) as TwinHorizonYears })
            }
            accessibilityLabel="Horizon years"
          />
          <SegmentedControl
            options={[
              { label: 'Monthly', value: 'monthly' },
              { label: 'Annual', value: 'annual' },
            ]}
            value={sim.granularity}
            onChange={(granularity) => patchSim({ granularity })}
            accessibilityLabel="Visualization granularity"
          />
        </View>

        <SegmentedControl
          options={[
            { label: 'Timeline', value: 'timeline' },
            { label: 'Baseline', value: 'baseline' },
            { label: `Events (${sim.events.length})`, value: 'events' },
            { label: 'Stress', value: 'stress' },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="Decision Twin section"
        />
      </View>

      {tab === 'timeline' ? (
        <View style={styles.body}>
          {comparison.limitations.length > 0 ? (
            <Card style={styles.card}>
              <View style={styles.warnHead}>
                <AlertTriangle size={16} color={colors.accent} />
                <Text
                  style={[
                    styles.cardTitle,
                    { color: colors.text, fontFamily: typography.fonts.semibold },
                  ]}
                >
                  Missing Baseline Information
                </Text>
              </View>
              {comparison.limitations.map((note) => (
                <Text
                  key={note}
                  style={[
                    styles.noteText,
                    { color: colors.textMuted, fontFamily: typography.fonts.regular },
                  ]}
                >
                  • {note}
                </Text>
              ))}
              <Button
                label="Go to Baseline"
                variant="secondary"
                onPress={() => setTab('baseline')}
              />
            </Card>
          ) : null}

          <TwinTimelineChart
            projections={comparison.baselineProjections}
            stressedProjections={comparison.stressedProjections}
            events={sim.events}
            granularity={sim.granularity}
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            currency={currency}
            locale={locale}
          />

          {comparison.crossover ? (
            <Card style={styles.card}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                Decision Crossover Analysis
              </Text>
              <Text
                style={[
                  styles.noteText,
                  { color: colors.text, fontFamily: typography.fonts.medium },
                ]}
              >
                {comparison.crossover.summary}
              </Text>
              {comparison.crossover.assumptions.map((a) => (
                <Text
                  key={a}
                  style={[
                    styles.noteText,
                    { color: colors.textMuted, fontFamily: typography.fonts.regular },
                  ]}
                >
                  • {a}
                </Text>
              ))}
            </Card>
          ) : null}

          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Simulation Actions
            </Text>
            <View style={styles.actionRow}>
              <Button
                label="Export Summary"
                onPress={handleExportSummary}
                icon={<Share2 size={15} color={colors.onPrimary} />}
              />
              <Button
                label="Duplicate"
                variant="secondary"
                onPress={() => {
                  const copy = duplicateSimulation(sim.id);
                  if (copy) router.replace(`/twin/${copy.id}` as never);
                }}
                icon={<Copy size={15} color={colors.text} />}
              />
            </View>
            {shareMsg ? (
              <Text
                style={[
                  styles.noteText,
                  { color: colors.success, fontFamily: typography.fonts.medium },
                ]}
              >
                {shareMsg}
              </Text>
            ) : null}
          </Card>
        </View>
      ) : null}

      {tab === 'baseline' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <View style={styles.baselineTop}>
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                Personal Financial Baseline
              </Text>
              <View style={styles.actionRow}>
                <Button
                  label={
                    isRecordStaleRelativeToContext(sim.baselineSyncedAt, context)
                      ? 'Sync Updated Context'
                      : 'Sync Personal Context'
                  }
                  variant="secondary"
                  onPress={() =>
                    patchSim({
                      baseline: contextToTwinBaseline(context, sim.baseline),
                      baselineSyncedAt: context.updatedAt,
                    })
                  }
                />
                <Button
                  label="Load Illustrative Demo"
                  variant="secondary"
                  onPress={() => updateBaseline(sim.id, { ...ILLUSTRATIVE_BASELINE })}
                />
              </View>
            </View>
            <Text
              style={[
                styles.noteText,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              All fields are optional. Omitted values are never silently treated
              as zero.
            </Text>

            <OptionalBaselineInput
              label="Monthly income"
              value={sim.baseline.monthlyIncome}
              suffix={currency}
              onChange={(monthlyIncome) => patchBaseline({ monthlyIncome })}
            />
            <OptionalBaselineInput
              label="Monthly fixed expenses"
              value={sim.baseline.monthlyFixedExpenses}
              suffix={currency}
              onChange={(monthlyFixedExpenses) =>
                patchBaseline({ monthlyFixedExpenses })
              }
            />
            <OptionalBaselineInput
              label="Monthly variable expenses"
              value={sim.baseline.monthlyVariableExpenses}
              suffix={currency}
              onChange={(monthlyVariableExpenses) =>
                patchBaseline({ monthlyVariableExpenses })
              }
            />
            <OptionalBaselineInput
              label="Current savings"
              value={sim.baseline.currentSavings}
              suffix={currency}
              onChange={(currentSavings) => patchBaseline({ currentSavings })}
            />
            <OptionalBaselineInput
              label="Existing debt"
              value={sim.baseline.existingDebt}
              suffix={currency}
              onChange={(existingDebt) => patchBaseline({ existingDebt })}
            />
            <OptionalBaselineInput
              label="Monthly debt repayment"
              value={sim.baseline.monthlyDebtRepayment}
              suffix={currency}
              onChange={(monthlyDebtRepayment) =>
                patchBaseline({ monthlyDebtRepayment })
              }
            />
            <OptionalBaselineInput
              label="Debt annual APR"
              value={sim.baseline.annualDebtAprPct}
              suffix="%"
              onChange={(annualDebtAprPct) =>
                patchBaseline({ annualDebtAprPct })
              }
            />
            <OptionalBaselineInput
              label="Expected annual income growth"
              value={sim.baseline.expectedIncomeGrowthPct}
              suffix="%"
              onChange={(expectedIncomeGrowthPct) =>
                patchBaseline({ expectedIncomeGrowthPct })
              }
            />
            <OptionalBaselineInput
              label="Expected annual expense growth"
              value={sim.baseline.expectedExpenseGrowthPct}
              suffix="%"
              onChange={(expectedExpenseGrowthPct) =>
                patchBaseline({ expectedExpenseGrowthPct })
              }
            />
          </Card>
        </View>
      ) : null}

      {tab === 'events' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              {editingEventId ? 'Edit Life Event' : 'Add Life Event'}
            </Text>

            <View style={styles.chipWrap}>
              {LIFE_EVENT_TYPES.map((meta) => {
                const active = meta.type === evType;
                return (
                  <Pressable
                    key={meta.type}
                    onPress={() => {
                      setEvType(meta.type);
                      setEvDirection(meta.defaultDirection);
                      setEvFreq(meta.defaultFrequency);
                    }}
                    style={[
                      styles.chip,
                      {
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active
                          ? colors.primary
                          : colors.surfaceAlt,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: active ? colors.onPrimary : colors.text,
                          fontFamily: typography.fonts.medium,
                        },
                      ]}
                    >
                      {meta.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={evName}
              onChangeText={setEvName}
              placeholder="Event name (e.g., Promotion, Relocation)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                },
              ]}
            />

            <SegmentedControl
              options={[
                { label: 'Inflow (+)', value: 'inflow' },
                { label: 'Outflow (−)', value: 'outflow' },
                { label: 'Asset Buy', value: 'asset_purchase' },
              ]}
              value={evDirection}
              onChange={setEvDirection}
              accessibilityLabel="Event direction"
            />

            <SegmentedControl
              options={[
                { label: 'Once', value: 'once' },
                { label: 'Monthly', value: 'monthly' },
                { label: 'Annual', value: 'annual' },
              ]}
              value={evFreq}
              onChange={setEvFreq}
              accessibilityLabel="Event frequency"
            />

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Start Month (1–{sim.horizonYears * 12})
                </Text>
                <TextInput
                  value={evMonth}
                  onChangeText={setEvMonth}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
              </View>
              <View style={styles.col}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Amount ({currency})
                </Text>
                <TextInput
                  value={evAmount}
                  onChangeText={setEvAmount}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
              </View>
            </View>

            <TextInput
              value={evDuration}
              onChangeText={setEvDuration}
              keyboardType="numeric"
              placeholder="Duration in months (optional)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                },
              ]}
            />

            <Button
              label={editingEventId ? 'Update Life Event' : 'Add Life Event'}
              onPress={handleSaveEvent}
              icon={<Plus size={15} color={colors.onPrimary} />}
              fullWidth
            />
          </Card>

          {sim.events.map((ev) => (
            <Card key={ev.id} style={styles.eventCard}>
              <View style={styles.eventRow}>
                <View style={styles.eventInfo}>
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text, fontFamily: typography.fonts.semibold },
                    ]}
                  >
                    {ev.name}
                  </Text>
                  <Text
                    style={[
                      styles.noteText,
                      { color: colors.textMuted, fontFamily: typography.fonts.regular },
                    ]}
                  >
                    Mo {ev.startMonth} · {ev.frequency} · {ev.direction} ·{' '}
                    {formatMoney(ev.amount, currency, locale)}
                    {ev.durationMonths ? ` · ${ev.durationMonths} mo` : ''}
                  </Text>
                </View>
                <View style={styles.eventBtns}>
                  <Button
                    label="Edit"
                    variant="secondary"
                    onPress={() => startEditEvent(ev)}
                  />
                  <Pressable
                    onPress={() => duplicateEvent(sim.id, ev.id)}
                    accessibilityLabel={`Duplicate ${ev.name}`}
                    style={[styles.iconBtn, { borderColor: colors.border }]}
                  >
                    <Copy size={14} color={colors.text} />
                  </Pressable>
                  <Pressable
                    onPress={() => removeEvent(sim.id, ev.id)}
                    accessibilityLabel={`Remove ${ev.name}`}
                    style={[styles.iconBtn, { borderColor: colors.border }]}
                  >
                    <Trash2 size={14} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {tab === 'stress' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <MechanicalToggle
              label="Enable Combined Stress Test"
              value={sim.stress.enabled}
              onChange={(enabled) =>
                patchSim({ stress: { ...sim.stress, enabled } })
              }
              onLabel="ON"
              offLabel="OFF"
            />

            <SliderField
              label="Income Decrease"
              value={sim.stress.incomeDropPct}
              onChangeValue={(incomeDropPct) =>
                patchSim({ stress: { ...sim.stress, incomeDropPct } })
              }
              min={0}
              max={60}
              step={5}
              suffix="%"
            />

            <SliderField
              label="Expense Surge"
              value={sim.stress.expenseSurgePct}
              onChangeValue={(expenseSurgePct) =>
                patchSim({ stress: { ...sim.stress, expenseSurgePct } })
              }
              min={0}
              max={60}
              step={5}
              suffix="%"
            />

            <SliderField
              label="Debt Interest Rate Increase"
              value={sim.stress.interestRateIncreasePct}
              onChangeValue={(interestRateIncreasePct) =>
                patchSim({ stress: { ...sim.stress, interestRateIncreasePct } })
              }
              min={0}
              max={15}
              step={0.5}
              suffix="%"
            />

            <SliderField
              label="Temporary Income Loss Duration"
              value={sim.stress.temporaryIncomeLossMonths}
              onChangeValue={(temporaryIncomeLossMonths) =>
                patchSim({
                  stress: { ...sim.stress, temporaryIncomeLossMonths },
                })
              }
              min={0}
              max={12}
              step={1}
              suffix="mo"
            />

            <SliderField
              label="Unexpected One-Time Expense"
              value={sim.stress.unexpectedOneTimeExpense}
              onChangeValue={(unexpectedOneTimeExpense) =>
                patchSim({
                  stress: { ...sim.stress, unexpectedOneTimeExpense },
                })
              }
              min={0}
              max={25000}
              step={500}
              prefix={currency}
            />
          </Card>

          {comparison.stressedProjections ? (
            <Card variant="instrument" style={styles.card}>
              <Text
                style={[
                  styles.cardTitle,
                  {
                    color: colors.accent,
                    fontFamily: typography.fonts.bold,
                  },
                ]}
              >
                STRESS TEST IMPACT
              </Text>
              <Text
                style={[
                  styles.noteText,
                  {
                    color: colors.textOnInstrument,
                    fontFamily: typography.fonts.medium,
                  },
                ]}
              >
                {comparison.rankingChangedUnderStress
                  ? 'Warning: Alternative ranking flips under stress!'
                  : 'Alternative ranking holds steady under these stress conditions.'}
              </Text>
              {comparison.stressedProjections.map((sp) => (
                <Text
                  key={sp.alternativeId}
                  style={[
                    styles.noteText,
                    {
                      color: colors.textMutedOnInstrument,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  • {sp.alternativeName}: Ending Cash Flow{' '}
                  {formatMoney(sp.endingCumulativeCashFlow, currency, locale)} ·
                  Lowest Savings{' '}
                  {formatMoney(sp.lowestSavingsBalance, currency, locale)} ·
                  Negative Months: {sp.negativeCashFlowMonths}
                </Text>
              ))}
            </Card>
          ) : null}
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
  controlsRow: {
    gap: spacing[2],
  },
  body: {
    gap: spacing[4],
  },
  card: {
    gap: spacing[3],
  },
  warnHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
  },
  noteText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  baselineTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  fieldGroup: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.sizes.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  chipText: {
    fontSize: typography.sizes.xs,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  col: {
    flex: 1,
    gap: 4,
  },
  eventCard: {
    gap: spacing[2],
  },
  eventRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  eventInfo: {
    flex: 1,
    gap: 2,
  },
  eventBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  iconBtn: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
