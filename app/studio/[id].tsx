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
  Archive,
  Check,
  Copy,
  GitCompare,
  Layers,
  Plus,
  Share2,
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
  SliderField,
  StudioMatrix,
} from '@/src/components';
import { formatMoney } from '@/src/engine';
import {
  CATEGORY_FIELD_CONFIG,
  DecisionCategory,
  DecisionWorkspace,
  evaluateDecisionWorkspace,
  generateDecisionBrief,
  QualitativeLevel,
  StudioAlternative,
} from '@/src/engine/decisionStudio';
import {
  computeDecisionLifecycleStage,
  isRecordStaleRelativeToContext,
} from '@/src/engine/integration';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import {
  createBlankAlternative,
  useStudioStore,
} from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type StudioTab = 'setup' | 'matrix' | 'scenarios' | 'brief';

const TAB_OPTIONS: { label: string; value: StudioTab }[] = [
  { label: 'Setup', value: 'setup' },
  { label: 'Matrix', value: 'matrix' },
  { label: 'Scenarios', value: 'scenarios' },
  { label: 'Brief', value: 'brief' },
];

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

function OptionalNumberInput({
  label,
  value,
  onChange,
  placeholder = 'Leave blank if unknown',
  prefix,
}: {
  label: string;
  value?: number;
  onChange: (val: number | undefined) => void;
  placeholder?: string;
  prefix?: string;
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
        {label} {prefix ? `(${prefix})` : ''}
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
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[
          styles.textInput,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.bg,
            fontFamily: typography.fonts.regular,
          },
        ]}
      />
    </View>
  );
}

export default function DecisionWorkspaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { currency, locale } = useSettingsStore();
  const {
    workspaces,
    upsertWorkspace,
    duplicateWorkspace,
    toggleArchiveWorkspace,
    updateStudioFollowUp,
  } = useStudioStore();
  const { simulations, createOrOpenFromStudio } = useTwinStore();
  const { lifeMaps } = useLifeMapStore();
  const { monitoredDecisions, addMonitoredDecision } = useRadarStore();
  const { context } = usePersonalContextStore();

  const workspace = workspaces.find((w) => w.id === id);
  const [activeTab, setActiveTab] = useState<StudioTab>('setup');
  const [newCriterionLabel, setNewCriterionLabel] = useState('');
  const [proDraft, setProDraft] = useState<Record<string, string>>({});
  const [conDraft, setConDraft] = useState<Record<string, string>>({});
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const [followUpStatus, setFollowUpStatus] = useState<
    'pending' | 'decided' | 'skipped'
  >(workspace?.followUp?.status ?? 'pending');
  const [chosenAltId, setChosenAltId] = useState<string | undefined>(
    workspace?.followUp?.chosenAlternativeId,
  );
  const [actualCost, setActualCost] = useState<number | undefined>(
    workspace?.followUp?.actualCost,
  );
  const [actualSavings, setActualSavings] = useState<number | undefined>(
    workspace?.followUp?.actualSavings,
  );
  const [journalNote, setJournalNote] = useState(
    workspace?.followUp?.journalNote ?? '',
  );
  const [savedFollowUp, setSavedFollowUp] = useState(false);

  const evaluation = useMemo(() => {
    if (!workspace) return null;
    return evaluateDecisionWorkspace(workspace);
  }, [workspace]);

  const briefText = useMemo(() => {
    if (!workspace || !evaluation) return '';
    return generateDecisionBrief(workspace, evaluation, currency, locale);
  }, [workspace, evaluation, currency, locale]);

  const linkedTwin = workspace
    ? simulations.find((s) => s.studioWorkspaceId === workspace.id)
    : undefined;
  const linkedLifeMapEntries = workspace
    ? lifeMaps.flatMap((lm) =>
        lm.entries
          .filter((e) => e.sourceKind === 'studio' && e.sourceId === workspace.id)
          .map((entry) => ({ lifeMapId: lm.id, entry })),
      )
    : [];
  const linkedMonitor = workspace
    ? monitoredDecisions.find(
        (m) => m.sourceKind === 'studio' && m.sourceId === workspace.id,
      )
    : undefined;
  const lifecycleStage = workspace
    ? computeDecisionLifecycleStage({
        studio: workspace,
        hasLinkedTwin: Boolean(linkedTwin),
        lifeMapEntries: linkedLifeMapEntries.map((x) => x.entry),
        monitored: linkedMonitor,
      })
    : 'considering';
  const contextStale = workspace
    ? isRecordStaleRelativeToContext(workspace.personalContextSyncedAt, context)
    : false;

  if (!workspace || !evaluation) {
    return (
      <Screen>
        <EmptyState
          icon={<Layers size={24} color={colors.textMuted} />}
          title="Decision workspace not found"
          body="Return to Decision Studio to open or create a workspace."
          actionLabel="Go to Decision Studio"
          onAction={() => router.replace('/studio' as never)}
        />
      </Screen>
    );
  }

  const fieldConfig = CATEGORY_FIELD_CONFIG[workspace.category];

  const patchWorkspace = (patch: Partial<DecisionWorkspace>) => {
    upsertWorkspace({ ...workspace, ...patch });
  };

  const patchAlternative = (
    altId: string,
    patch: Partial<StudioAlternative>,
  ) => {
    patchWorkspace({
      alternatives: workspace.alternatives.map((a) =>
        a.id === altId ? { ...a, ...patch } : a,
      ),
    });
  };

  const handleAddAlternative = () => {
    if (workspace.alternatives.length >= 5) return;
    const nextLetter = String.fromCharCode(65 + workspace.alternatives.length);
    patchWorkspace({
      alternatives: [
        ...workspace.alternatives,
        createBlankAlternative(
          `Option ${nextLetter}`,
          workspace.alternatives.length + 1,
        ),
      ],
    });
  };

  const handleRemoveAlternative = (altId: string) => {
    if (workspace.alternatives.length <= 1) return;
    patchWorkspace({
      alternatives: workspace.alternatives.filter((a) => a.id !== altId),
    });
  };

  const handleAddCriterion = () => {
    const trimmed = newCriterionLabel.trim();
    if (!trimmed) return;
    const customId = `custom_${Date.now().toString(36)}`;
    patchWorkspace({
      criteria: [
        ...workspace.criteria,
        { id: customId, label: trimmed, weight: 10, isCustom: true },
      ],
    });
    setNewCriterionLabel('');
  };

  const handleShareBrief = async () => {
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
          await navigator.clipboard.writeText(briefText);
          setShareStatus('Decision Brief copied to clipboard.');
          return;
        }
      }
      await Share.share({ message: briefText, title: workspace.title });
      setShareStatus('Decision Brief shared.');
    } catch {
      setShareStatus('Could not share Decision Brief.');
    }
  };

  const handleSaveFollowUp = () => {
    updateStudioFollowUp(workspace.id, {
      status: followUpStatus,
      chosenAlternativeId: chosenAltId,
      actualCost,
      actualSavings,
      journalNote: journalNote.trim() || undefined,
    });
    setSavedFollowUp(true);
    setTimeout(() => setSavedFollowUp(false), 1800);
  };

  return (
    <Screen>
      <View style={styles.topHeader}>
        <View style={styles.topBadges}>
          <Pill label={fieldConfig.label.toUpperCase()} tone="neutral" />
          <Pill label={`${workspace.horizonMonths} MO HORIZON`} tone="accent" />
          <Pill label={`STAGE: ${lifecycleStage.toUpperCase()}`} tone="success" />
          {contextStale ? <Pill label="CONTEXT UPDATED" tone="accent" /> : null}
          {workspace.archived ? <Pill label="ARCHIVED" tone="neutral" /> : null}
        </View>
        <SectionHeader
          title={workspace.title}
          subtitle={workspace.objective || 'Define objective, alternatives & priorities.'}
        />
        <SegmentedControl
          options={TAB_OPTIONS}
          value={activeTab}
          onChange={setActiveTab}
          accessibilityLabel="Decision Studio section"
        />
      </View>

      {activeTab === 'setup' ? (
        <View style={styles.tabBody}>
          <Card style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Decision Context
            </Text>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.text, fontFamily: typography.fonts.medium },
                ]}
              >
                Title
              </Text>
              <TextInput
                value={workspace.title}
                onChangeText={(title) => patchWorkspace({ title })}
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.text, fontFamily: typography.fonts.medium },
                ]}
              >
                Category (adapts alternative fields)
              </Text>
              <View style={styles.chipWrap}>
                {CATEGORIES.map((cat) => {
                  const active = cat === workspace.category;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => patchWorkspace({ category: cat })}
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
                        {CATEGORY_FIELD_CONFIG[cat].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.text, fontFamily: typography.fonts.medium },
                ]}
              >
                Personal Objective
              </Text>
              <TextInput
                value={workspace.objective}
                onChangeText={(objective) => patchWorkspace({ objective })}
                placeholder="What does a successful outcome look like?"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.fieldLabel,
                  { color: colors.text, fontFamily: typography.fonts.medium },
                ]}
              >
                Description & Decision Deadline (optional)
              </Text>
              <TextInput
                value={workspace.description}
                onChangeText={(description) => patchWorkspace({ description })}
                placeholder="Context, constraints, or non-negotiables"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <TextInput
                value={workspace.deadline ?? ''}
                onChangeText={(deadline) =>
                  patchWorkspace({ deadline: deadline || undefined })
                }
                placeholder="Deadline (e.g., 2026-06-30)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </View>

            <SliderField
              label="Evaluation Horizon"
              value={workspace.horizonMonths}
              onChangeValue={(horizonMonths) =>
                patchWorkspace({ horizonMonths })
              }
              min={3}
              max={120}
              step={3}
              suffix="mo"
            />
          </Card>

          <View style={styles.altHeaderRow}>
            <SectionHeader
              title={`Alternatives (${workspace.alternatives.length}/5)`}
              subtitle="Leave unknown numbers blank — missing data is tracked explicitly."
            />
            {workspace.alternatives.length < 5 ? (
              <Button
                label="Add Alternative"
                variant="secondary"
                onPress={handleAddAlternative}
                icon={<Plus size={15} color={colors.text} />}
              />
            ) : null}
          </View>

          {workspace.alternatives.map((alt, idx) => (
            <Card key={alt.id} style={styles.cardGap}>
              <View style={styles.altTitleRow}>
                <Text
                  style={[
                    styles.altNum,
                    { color: colors.textMuted, fontFamily: typography.fonts.semibold },
                  ]}
                >
                  ALTERNATIVE 0{idx + 1}
                </Text>
                {workspace.alternatives.length > 1 ? (
                  <Pressable
                    onPress={() => handleRemoveAlternative(alt.id)}
                    accessibilityLabel={`Remove ${alt.name}`}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                ) : null}
              </View>

              <TextInput
                value={alt.name}
                onChangeText={(name) => patchAlternative(alt.id, { name })}
                placeholder="Alternative name"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              />

              {fieldConfig.showInitialCost ? (
                <OptionalNumberInput
                  label={fieldConfig.initialCostLabel}
                  value={alt.initialCost}
                  prefix={currency}
                  onChange={(initialCost) =>
                    patchAlternative(alt.id, { initialCost })
                  }
                />
              ) : null}

              {fieldConfig.showRecurringCost ? (
                <OptionalNumberInput
                  label={fieldConfig.recurringCostLabel}
                  value={alt.recurringMonthlyCost}
                  prefix={`${currency}/mo`}
                  onChange={(recurringMonthlyCost) =>
                    patchAlternative(alt.id, { recurringMonthlyCost })
                  }
                />
              ) : null}

              {fieldConfig.showExpectedBenefit ? (
                <OptionalNumberInput
                  label={fieldConfig.expectedBenefitLabel}
                  value={alt.expectedMonthlyBenefit}
                  prefix={`${currency}/mo`}
                  onChange={(expectedMonthlyBenefit) =>
                    patchAlternative(alt.id, { expectedMonthlyBenefit })
                  }
                />
              ) : null}

              {fieldConfig.showTimeHours ? (
                <OptionalNumberInput
                  label={fieldConfig.timeHoursLabel}
                  value={alt.timeHoursPerWeek}
                  prefix="hrs/wk"
                  onChange={(timeHoursPerWeek) =>
                    patchAlternative(alt.id, { timeHoursPerWeek })
                  }
                />
              ) : null}

              <View style={styles.qualRow}>
                <View style={styles.qualCol}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.text, fontFamily: typography.fonts.medium },
                    ]}
                  >
                    Risk Level
                  </Text>
                  <SegmentedControl
                    options={[
                      { label: 'Low', value: 'low' },
                      { label: 'Med', value: 'medium' },
                      { label: 'High', value: 'high' },
                    ]}
                    value={alt.riskLevel ?? 'medium'}
                    onChange={(riskLevel: QualitativeLevel) =>
                      patchAlternative(alt.id, { riskLevel })
                    }
                    accessibilityLabel={`${alt.name} risk level`}
                  />
                </View>

                <View style={styles.qualCol}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.text, fontFamily: typography.fonts.medium },
                    ]}
                  >
                    Flexibility
                  </Text>
                  <SegmentedControl
                    options={[
                      { label: 'Low', value: 'low' },
                      { label: 'Med', value: 'medium' },
                      { label: 'High', value: 'high' },
                    ]}
                    value={alt.flexibility ?? 'medium'}
                    onChange={(flexibility: QualitativeLevel) =>
                      patchAlternative(alt.id, { flexibility })
                    }
                    accessibilityLabel={`${alt.name} flexibility`}
                  />
                </View>
              </View>

              <SliderField
                label="Convenience (1–10)"
                value={alt.convenienceScore ?? 5}
                onChangeValue={(convenienceScore) =>
                  patchAlternative(alt.id, { convenienceScore })
                }
                min={1}
                max={10}
                step={1}
                suffix="/10"
              />

              <SliderField
                label="Long-term Benefit (1–10)"
                value={alt.longTermBenefitScore ?? 5}
                onChangeValue={(longTermBenefitScore) =>
                  patchAlternative(alt.id, { longTermBenefitScore })
                }
                min={1}
                max={10}
                step={1}
                suffix="/10"
              />

              {/* Custom Criteria Scores */}
              {workspace.criteria
                .filter((c) => c.isCustom)
                .map((crit) => (
                  <SliderField
                    key={crit.id}
                    label={`${crit.label} (1–10)`}
                    value={alt.customScores?.[crit.id] ?? 5}
                    onChangeValue={(val) =>
                      patchAlternative(alt.id, {
                        customScores: {
                          ...(alt.customScores ?? {}),
                          [crit.id]: val,
                        },
                      })
                    }
                    min={1}
                    max={10}
                    step={1}
                    suffix="/10"
                  />
                ))}

              {/* Pros & Cons */}
              <View style={styles.inlineAddRow}>
                <TextInput
                  value={proDraft[alt.id] ?? ''}
                  onChangeText={(t) =>
                    setProDraft((s) => ({ ...s, [alt.id]: t }))
                  }
                  placeholder="Add an advantage (+)"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.textInput,
                    styles.flexInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
                <Button
                  label="+ Pro"
                  variant="secondary"
                  onPress={() => {
                    const txt = (proDraft[alt.id] ?? '').trim();
                    if (!txt) return;
                    patchAlternative(alt.id, { pros: [...alt.pros, txt] });
                    setProDraft((s) => ({ ...s, [alt.id]: '' }));
                  }}
                />
              </View>

              <View style={styles.inlineAddRow}>
                <TextInput
                  value={conDraft[alt.id] ?? ''}
                  onChangeText={(t) =>
                    setConDraft((s) => ({ ...s, [alt.id]: t }))
                  }
                  placeholder="Add a disadvantage (−)"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.textInput,
                    styles.flexInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
                <Button
                  label="+ Con"
                  variant="secondary"
                  onPress={() => {
                    const txt = (conDraft[alt.id] ?? '').trim();
                    if (!txt) return;
                    patchAlternative(alt.id, { cons: [...alt.cons, txt] });
                    setConDraft((s) => ({ ...s, [alt.id]: '' }));
                  }}
                />
              </View>

              <TextInput
                value={alt.notes}
                onChangeText={(notes) => patchAlternative(alt.id, { notes })}
                placeholder="Custom notes for this alternative"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </Card>
          ))}

          <Button
            label="Compare in Matrix"
            onPress={() => setActiveTab('matrix')}
            icon={<GitCompare size={16} color={colors.onPrimary} />}
            fullWidth
          />
        </View>
      ) : null}

      {activeTab === 'matrix' ? (
        <View style={styles.tabBody}>
          <Card style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Priority Weights (Normalized Live)
            </Text>
            {evaluation.weightWarnings.map((w) => (
              <Text
                key={w}
                style={[
                  styles.warnText,
                  { color: colors.accent, fontFamily: typography.fonts.medium },
                ]}
              >
                {w}
              </Text>
            ))}

            {evaluation.normalizedCriteria.map((crit) => (
              <SliderField
                key={crit.id}
                label={`${crit.label} (${crit.weightPct}%)`}
                value={crit.weight}
                onChangeValue={(weight) =>
                  patchWorkspace({
                    criteria: workspace.criteria.map((c) =>
                      c.id === crit.id ? { ...c, weight } : c,
                    ),
                  })
                }
                min={0}
                max={100}
                step={5}
                suffix="wt"
              />
            ))}

            <View style={styles.inlineAddRow}>
              <TextInput
                value={newCriterionLabel}
                onChangeText={setNewCriterionLabel}
                placeholder="Add custom priority criterion"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.textInput,
                  styles.flexInput,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <Button
                label="Add"
                variant="secondary"
                onPress={handleAddCriterion}
              />
            </View>
          </Card>

          <StudioMatrix
            evaluation={evaluation}
            currency={currency}
            locale={locale}
          />
        </View>
      ) : null}

      {activeTab === 'scenarios' ? (
        <View style={styles.tabBody}>
          <Card style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Decision Flip Points
            </Text>
            {evaluation.flipPoints.map((fp) => (
              <View
                key={fp.id}
                style={[
                  styles.flipBox,
                  {
                    borderColor: fp.valid ? colors.primary : colors.border,
                    backgroundColor: colors.surfaceAlt,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.flipTitle,
                    { color: colors.text, fontFamily: typography.fonts.semibold },
                  ]}
                >
                  {fp.title}
                </Text>
                <Text
                  style={[
                    styles.flipBody,
                    {
                      color: colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {fp.valid ? fp.reasoning : fp.uncomputableReason ?? fp.reasoning}
                </Text>
              </View>
            ))}
          </Card>

          <Card variant="instrument" style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                {
                  color: colors.textOnInstrument,
                  fontFamily: typography.fonts.bold,
                },
              ]}
            >
              Best / Expected / Worst Scenarios
            </Text>
            <Text
              style={[
                styles.flipBody,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              Most sensitive assumption: {evaluation.mostSensitiveAssumption}
              {evaluation.preferenceChangesAcrossScenarios
                ? ' · Preferred option flips under stress!'
                : ' · Preferred option holds steady across all 3 scenarios.'}
            </Text>

            <SliderField
              label="Worst-Case Cost Multiplier"
              value={Math.round(workspace.scenarios.worst.costMultiplier * 100)}
              onChangeValue={(pct) =>
                patchWorkspace({
                  scenarios: {
                    ...workspace.scenarios,
                    worst: {
                      ...workspace.scenarios.worst,
                      costMultiplier: pct / 100,
                    },
                  },
                })
              }
              min={100}
              max={200}
              step={5}
              suffix="%"
            />

            <SliderField
              label="Best-Case Benefit Multiplier"
              value={Math.round(workspace.scenarios.best.benefitMultiplier * 100)}
              onChangeValue={(pct) =>
                patchWorkspace({
                  scenarios: {
                    ...workspace.scenarios,
                    best: {
                      ...workspace.scenarios.best,
                      benefitMultiplier: pct / 100,
                    },
                  },
                })
              }
              min={100}
              max={200}
              step={5}
              suffix="%"
            />

            {evaluation.scenarios.map((sc) => {
              const prefLeader =
                evaluation.alternatives.find(
                  (a) => a.id === sc.preferenceLeaderId,
                )?.name ?? 'N/A';
              const finLeader =
                evaluation.alternatives.find(
                  (a) => a.id === sc.financialLeaderId,
                )?.name ?? 'N/A';
              return (
                <View
                  key={sc.key}
                  style={[
                    styles.scenarioRow,
                    { backgroundColor: '#1E2220', borderColor: '#2E3330' },
                  ]}
                >
                  <Text
                    style={[
                      styles.flipTitle,
                      {
                        color: colors.accent,
                        fontFamily: typography.fonts.semibold,
                      },
                    ]}
                  >
                    {sc.label}
                  </Text>
                  <Text
                    style={[
                      styles.flipBody,
                      {
                        color: colors.textOnInstrument,
                        fontFamily: typography.fonts.regular,
                      },
                    ]}
                  >
                    Priority Lead: {prefLeader} · Financial Lead: {finLeader}
                  </Text>
                  {sc.outcomes.map((o) => (
                    <Text
                      key={o.alternativeId}
                      style={[
                        styles.scenarioDetail,
                        {
                          color: colors.textMutedOnInstrument,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      • {o.name}:{' '}
                      {o.netFinancialCost !== null
                        ? formatMoney(o.netFinancialCost, currency, locale)
                        : 'Incomplete'}{' '}
                      | {o.preferenceScore ?? '—'}/100
                    </Text>
                  ))}
                </View>
              );
            })}
          </Card>
        </View>
      ) : null}

      {activeTab === 'brief' ? (
        <View style={styles.tabBody}>
          <Card style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Shareable Decision Brief
            </Text>
            <Text
              selectable
              style={[
                styles.briefText,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              {briefText}
            </Text>
            <View style={styles.briefActions}>
              <Button
                label="Launch Decision Twin"
                onPress={() => {
                  const sim = createOrOpenFromStudio(workspace, context);
                  router.push(`/twin/${sim.id}` as never);
                }}
              />
              {!linkedMonitor ? (
                <Button
                  label="Monitor in Radar"
                  variant="secondary"
                  onPress={() => {
                    const alt0 = workspace.alternatives[0];
                    addMonitoredDecision({
                      sourceKind: 'studio',
                      sourceId: workspace.id,
                      title: workspace.title,
                      currency,
                      originalSnapshot: {
                        initialCost: alt0?.initialCost,
                        recurringMonthlyCost: alt0?.recurringMonthlyCost,
                        expectedMonthlyBenefit: alt0?.expectedMonthlyBenefit,
                        preferredId: alt0?.id,
                        preferredName: alt0?.name,
                      },
                      actuals: {},
                    });
                    router.push('/radar' as never);
                  }}
                />
              ) : (
                <Button
                  label="Open Radar Monitor"
                  variant="secondary"
                  onPress={() => router.push('/radar' as never)}
                />
              )}
              <Button
                label="Share / Copy Brief"
                onPress={handleShareBrief}
                icon={<Share2 size={15} color={colors.onPrimary} />}
              />
              <Button
                label="Duplicate"
                variant="secondary"
                onPress={() => {
                  const copy = duplicateWorkspace(workspace.id);
                  if (copy) router.replace(`/studio/${copy.id}` as never);
                }}
                icon={<Copy size={15} color={colors.text} />}
              />
              <Button
                label={workspace.archived ? 'Unarchive' : 'Archive'}
                variant="secondary"
                onPress={() => toggleArchiveWorkspace(workspace.id)}
                icon={<Archive size={15} color={colors.text} />}
              />
            </View>
            {shareStatus ? (
              <Text
                style={[
                  styles.warnText,
                  { color: colors.success, fontFamily: typography.fonts.medium },
                ]}
              >
                {shareStatus}
              </Text>
            ) : null}
          </Card>

          <Card style={styles.cardGap}>
            <Text
              style={[
                styles.sectionHeading,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Outcome Follow-Up & Journal
            </Text>
            <SegmentedControl
              options={[
                { label: 'Pending', value: 'pending' },
                { label: 'Decided', value: 'decided' },
                { label: 'Skipped', value: 'skipped' },
              ]}
              value={followUpStatus}
              onChange={setFollowUpStatus}
              accessibilityLabel="Decision follow-up status"
            />
            {followUpStatus === 'decided' ? (
              <View style={styles.chipWrap}>
                {workspace.alternatives.map((alt) => {
                  const active = chosenAltId === alt.id;
                  return (
                    <Pressable
                      key={alt.id}
                      onPress={() => setChosenAltId(alt.id)}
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
                        {alt.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <OptionalNumberInput
              label="Actual Cost"
              value={actualCost}
              prefix={currency}
              onChange={setActualCost}
            />
            <OptionalNumberInput
              label="Actual Money Saved"
              value={actualSavings}
              prefix={currency}
              onChange={setActualSavings}
            />
            <TextInput
              value={journalNote}
              onChangeText={setJournalNote}
              placeholder="What happened after you made this decision?"
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.textInput,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.bg,
                },
              ]}
            />
            <Button
              label={savedFollowUp ? 'Saved Outcome' : 'Save Outcome'}
              onPress={handleSaveFollowUp}
              icon={
                savedFollowUp ? (
                  <Check size={15} color={colors.onPrimary} />
                ) : undefined
              }
            />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topHeader: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  topBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  tabBody: {
    gap: spacing[4],
  },
  cardGap: {
    gap: spacing[3],
  },
  sectionHeading: {
    fontSize: typography.sizes.lg,
  },
  fieldGroup: {
    gap: spacing[1],
  },
  fieldLabel: {
    fontSize: typography.sizes.xs,
  },
  textInput: {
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
  altHeaderRow: {
    gap: spacing[2],
  },
  altTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  altNum: {
    fontSize: 11,
    letterSpacing: 1,
  },
  qualRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  qualCol: {
    flex: 1,
    gap: spacing[1],
  },
  inlineAddRow: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
  },
  flexInput: {
    flex: 1,
  },
  warnText: {
    fontSize: typography.sizes.xs,
  },
  flipBox: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: spacing[1],
  },
  flipTitle: {
    fontSize: typography.sizes.sm,
  },
  flipBody: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  scenarioRow: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    gap: 4,
  },
  scenarioDetail: {
    fontSize: typography.sizes.xs,
  },
  briefText: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
    fontSize: typography.sizes.xs,
    lineHeight: 18,
  },
  briefActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
