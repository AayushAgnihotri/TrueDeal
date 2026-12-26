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
import { useRouter } from 'expo-router';
import {
  ArrowUpRight,
  Bell,
  Pause,
  Play,
  Plus,
  Radar,
  RefreshCw,
  Share2,
  Trash2,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  MechanicalToggle,
  Pill,
  RadarPriceChart,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { formatMoney } from '@/src/engine';
import { applyApprovedStudioUpdate } from '@/src/engine/integration';
import {
  computeAnnualizedCost,
  evaluateDecisionDrift,
  extractWatchlistHintsFromUrl,
  OpportunityStatus,
  summarizeRadarImpact,
} from '@/src/engine/opportunityRadar';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type RadarTab = 'inbox' | 'decisions' | 'watchlist' | 'recurring';

export default function OpportunityRadarHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { currency, locale } = useSettingsStore();
  const { workspaces: studios, upsertWorkspace } = useStudioStore();
  const { simulations: twins } = useTwinStore();
  const { lifeMaps } = useLifeMapStore();

  const radar = useRadarStore();
  const [tab, setTab] = useState<RadarTab>('inbox');
  const [statusFilter, setStatusFilter] = useState<'all' | OpportunityStatus>(
    'all',
  );
  const [searchQuery, setSearchQuery] = useState('');

  // Watchlist composer
  const [wlUrl, setWlUrl] = useState('');
  const [wlName, setWlName] = useState('');
  const [wlMerchant, setWlMerchant] = useState('');
  const [wlCurrent, setWlCurrent] = useState('');
  const [wlTarget, setWlTarget] = useState('');
  const [newObsPrice, setNewObsPrice] = useState<Record<string, string>>({});

  // Recurring composer
  const [recName, setRecName] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recFreq, setRecFreq] = useState<'monthly' | 'annual'>('monthly');
  const [recDate, setRecDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [recRateUpdate, setRecRateUpdate] = useState<Record<string, string>>({});

  // Decision actuals draft
  const [actualCostDraft, setActualCostDraft] = useState<
    Record<string, string>
  >({});
  const [actualBenefitDraft, setActualBenefitDraft] = useState<
    Record<string, string>
  >({});
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const sources = useMemo(
    () => ({ studios, twins, lifeMaps }),
    [studios, twins, lifeMaps],
  );

  const impact = useMemo(
    () => summarizeRadarImpact(radar.opportunities, radar.recurringExpenses),
    [radar.opportunities, radar.recurringExpenses],
  );

  const filteredOpps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return radar.opportunities.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (
        q &&
        !o.title.toLowerCase().includes(q) &&
        !o.explanation.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [radar.opportunities, statusFilter, searchQuery]);

  const handleRefresh = () => {
    radar.refreshOpportunities(sources, locale);
  };

  const handleParseWatchlistUrl = () => {
    const parsed = extractWatchlistHintsFromUrl(wlUrl);
    if (parsed.valid) {
      if (!wlName.trim()) setWlName(parsed.extractedTitle);
      if (!wlMerchant.trim()) setWlMerchant(parsed.marketplace);
      if (parsed.extractedPrice !== null && !wlCurrent.trim()) {
        setWlCurrent(String(parsed.extractedPrice));
      }
    }
  };

  const handleAddWatchlist = () => {
    if (!wlName.trim() || !wlTarget.trim()) return;
    radar.addWatchlist({
      name: wlName.trim(),
      url: wlUrl.trim() || undefined,
      merchant: wlMerchant.trim() || 'Manual listing',
      currency,
      targetPrice: Math.max(0, Number(wlTarget) || 0),
      initialObservedPrice:
        wlCurrent.trim() !== '' ? Math.max(0, Number(wlCurrent) || 0) : undefined,
    });
    setWlUrl('');
    setWlName('');
    setWlMerchant('');
    setWlCurrent('');
    setWlTarget('');
    radar.refreshOpportunities(sources, locale);
  };

  const handleAddRecurring = () => {
    if (!recName.trim() || !recAmount.trim()) return;
    radar.addRecurringExpense({
      serviceName: recName.trim(),
      amount: Math.max(0, Number(recAmount) || 0),
      currency,
      frequency: recFreq,
      nextRenewalDate: recDate.trim() || new Date().toISOString().slice(0, 10),
      reminderDaysBefore: 14,
      notes: '',
    });
    setRecName('');
    setRecAmount('');
    radar.refreshOpportunities(sources, locale);
  };

  const handleExportRadar = async () => {
    const payload = JSON.stringify(
      {
        schemaVersion: radar.schemaVersion,
        watchlists: radar.watchlists,
        recurringExpenses: radar.recurringExpenses,
        monitoredDecisions: radar.monitoredDecisions,
        opportunities: radar.opportunities,
        notificationPrefs: radar.notificationPrefs,
      },
      null,
      2,
    );
    try {
      if (
        Platform.OS === 'web' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard
      ) {
        await navigator.clipboard.writeText(payload);
        setExportMsg('Radar backup JSON copied to clipboard.');
        return;
      }
      await Share.share({ message: payload, title: 'TrueDeal Opportunity Radar' });
      setExportMsg('Radar backup shared.');
    } catch {
      setExportMsg('Could not export Radar JSON.');
    }
  };

  const openRef = (kind: string, refId: string) => {
    if (kind === 'studio') router.push(`/studio/${refId}` as never);
    else if (kind === 'twin') router.push(`/twin/${refId}` as never);
    else if (kind === 'lifemap') router.push(`/lifemap/${refId}` as never);
    else if (kind === 'watchlist') setTab('watchlist');
    else if (kind === 'recurring') setTab('recurring');
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pill label="OPPORTUNITY RADAR · PROACTIVE MONITOR" tone="accent" />
        <SectionHeader
          title="Opportunity Radar"
          subtitle="Monitor decision drift, product price observations, and upcoming recurring renewals in one inbox."
        />
      </View>

      {/* Summary Instrument Card */}
      <Card variant="instrument" style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View style={styles.summaryTitleRow}>
            <Radar size={18} color={colors.accent} />
            <Text
              style={[
                styles.summaryTag,
                { color: colors.accent, fontFamily: typography.fonts.semibold },
              ]}
            >
              RADAR STATUS ·{' '}
              {radar.notificationPrefs.monitoringPaused ? 'PAUSED' : 'ACTIVE'}
            </Text>
          </View>
          <Button
            label="Refresh"
            variant="secondary"
            onPress={handleRefresh}
            icon={<RefreshCw size={14} color={colors.text} />}
          />
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: colors.textOnInstrument }]}>
              {impact.activeOpportunitiesCount}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMutedOnInstrument }]}>
              Active Alerts
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: colors.accent }]}>
              {impact.actionRequiredCount}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMutedOnInstrument }]}>
              Action Needed
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={[styles.kpiVal, { color: colors.textOnInstrument }]}>
              {formatMoney(impact.totalPotentialSavings, currency, locale)}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMutedOnInstrument }]}>
              Identified Impact
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.limitationNote,
            {
              color: colors.textMutedOnInstrument,
              fontFamily: typography.fonts.regular,
            },
          ]}
        >
          Monitoring uses verified local records and user-entered observations.
          Automated background price scraping and bank feeds are not enabled.
        </Text>
      </Card>

      <View style={styles.tabsWrap}>
        <SegmentedControl
          options={[
            { label: `Inbox (${radar.opportunities.length})`, value: 'inbox' },
            {
              label: `Decisions (${radar.monitoredDecisions.length})`,
              value: 'decisions',
            },
            { label: `Watchlist (${radar.watchlists.length})`, value: 'watchlist' },
            {
              label: `Recurring (${radar.recurringExpenses.length})`,
              value: 'recurring',
            },
          ]}
          value={tab}
          onChange={setTab}
          accessibilityLabel="Opportunity Radar section"
        />
      </View>

      {tab === 'inbox' ? (
        <View style={styles.body}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search opportunities..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
          />

          <View style={styles.filterWrap}>
            {(
              [
                'all',
                'new',
                'investigating',
                'action_required',
                'resolved',
                'dismissed',
              ] as const
            ).map((st) => {
              const active = st === statusFilter;
              return (
                <Pressable
                  key={st}
                  onPress={() => setStatusFilter(st)}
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
                    {st.replace('_', ' ').toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {filteredOpps.length === 0 ? (
            <EmptyState
              icon={<Radar size={24} color={colors.textMuted} />}
              title="No matching opportunities"
              body="Add a decision to monitor, a watchlist item, or a recurring expense, then tap Refresh."
            />
          ) : (
            filteredOpps.map((opp) => (
              <Card key={opp.id} style={styles.card}>
                <View style={styles.oppTop}>
                  <Pill
                    label={opp.status.replace('_', ' ').toUpperCase()}
                    tone={opp.status === 'action_required' ? 'accent' : 'neutral'}
                  />
                  <Pill
                    label={opp.confidence.replace('_', ' ').toUpperCase()}
                    tone="neutral"
                  />
                </View>

                <Text
                  style={[
                    styles.cardTitle,
                    { color: colors.text, fontFamily: typography.fonts.bold },
                  ]}
                >
                  {opp.title}
                </Text>
                <Text
                  style={[
                    styles.note,
                    { color: colors.text, fontFamily: typography.fonts.regular },
                  ]}
                >
                  {opp.explanation}
                </Text>
                <Text
                  style={[
                    styles.meta,
                    { color: colors.textMuted, fontFamily: typography.fonts.regular },
                  ]}
                >
                  Source: {opp.sourceAttribution} · Action: {opp.recommendedAction}
                </Text>

                <View style={styles.oppActions}>
                  {opp.decisionRef ? (
                    <Button
                      label={`Open ${opp.decisionRef.kind}`}
                      variant="secondary"
                      onPress={() =>
                        openRef(opp.decisionRef!.kind, opp.decisionRef!.id)
                      }
                      icon={<ArrowUpRight size={14} color={colors.text} />}
                    />
                  ) : null}
                  <Button
                    label="Investigate"
                    variant="secondary"
                    onPress={() =>
                      radar.updateOpportunityStatus(opp.id, 'investigating')
                    }
                  />
                  <Button
                    label="Resolve"
                    variant="secondary"
                    onPress={() =>
                      radar.updateOpportunityStatus(opp.id, 'resolved')
                    }
                  />
                  <Button
                    label="Dismiss"
                    variant="ghost"
                    onPress={() =>
                      radar.updateOpportunityStatus(opp.id, 'dismissed')
                    }
                  />
                </View>
              </Card>
            ))
          )}
        </View>
      ) : null}

      {tab === 'decisions' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Monitor Existing Decisions
            </Text>
            {studios.map((s) => {
              const added = radar.monitoredDecisions.some(
                (m) => m.sourceKind === 'studio' && m.sourceId === s.id,
              );
              const alt0 = s.alternatives[0];
              return (
                <View key={`ms-${s.id}`} style={styles.rowBetween}>
                  <Text style={[styles.rowName, { color: colors.text }]}>
                    [Studio] {s.title}
                  </Text>
                  <Button
                    label={added ? 'Monitoring' : 'Monitor'}
                    variant="secondary"
                    disabled={added}
                    onPress={() =>
                      radar.addMonitoredDecision({
                        sourceKind: 'studio',
                        sourceId: s.id,
                        title: s.title,
                        currency,
                        originalSnapshot: {
                          initialCost: alt0?.initialCost,
                          recurringMonthlyCost: alt0?.recurringMonthlyCost,
                          expectedMonthlyBenefit: alt0?.expectedMonthlyBenefit,
                          preferredId: alt0?.id,
                          preferredName: alt0?.name,
                        },
                        actuals: {},
                      })
                    }
                  />
                </View>
              );
            })}
            {twins.map((t) => {
              const added = radar.monitoredDecisions.some(
                (m) => m.sourceKind === 'twin' && m.sourceId === t.id,
              );
              return (
                <View key={`mt-${t.id}`} style={styles.rowBetween}>
                  <Text style={[styles.rowName, { color: colors.text }]}>
                    [Twin] {t.title}
                  </Text>
                  <Button
                    label={added ? 'Monitoring' : 'Monitor'}
                    variant="secondary"
                    disabled={added}
                    onPress={() =>
                      radar.addMonitoredDecision({
                        sourceKind: 'twin',
                        sourceId: t.id,
                        title: t.title,
                        currency,
                        originalSnapshot: {
                          recurringMonthlyCost:
                            t.alternatives[0]?.recurringMonthlyCost,
                          expectedMonthlyBenefit:
                            t.alternatives[0]?.expectedMonthlyBenefit,
                        },
                        actuals: {},
                      })
                    }
                  />
                </View>
              );
            })}
            {lifeMaps.map((l) => {
              const added = radar.monitoredDecisions.some(
                (m) => m.sourceKind === 'lifemap' && m.sourceId === l.id,
              );
              return (
                <View key={`ml-${l.id}`} style={styles.rowBetween}>
                  <Text style={[styles.rowName, { color: colors.text }]}>
                    [LifeMap] {l.title}
                  </Text>
                  <Button
                    label={added ? 'Monitoring' : 'Monitor'}
                    variant="secondary"
                    disabled={added}
                    onPress={() =>
                      radar.addMonitoredDecision({
                        sourceKind: 'lifemap',
                        sourceId: l.id,
                        title: l.title,
                        currency: l.currency,
                        originalSnapshot: {},
                        actuals: {},
                      })
                    }
                  />
                </View>
              );
            })}
          </Card>

          {radar.monitoredDecisions.map((mon) => {
            const drift = evaluateDecisionDrift(mon, sources);
            return (
              <Card key={mon.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Pressable
                    onPress={() => openRef(mon.sourceKind, mon.sourceId)}
                    style={styles.linkRow}
                  >
                    <Text
                      style={[
                        styles.cardTitle,
                        { color: colors.primary, fontFamily: typography.fonts.bold },
                      ]}
                    >
                      {mon.title}
                    </Text>
                    <ArrowUpRight size={15} color={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => radar.removeMonitoredDecision(mon.id)}
                    accessibilityLabel={`Stop monitoring ${mon.title}`}
                  >
                    <Trash2 size={16} color={colors.danger} />
                  </Pressable>
                </View>

                <Text style={[styles.note, { color: colors.textMuted }]}>
                  {drift.explanation}
                </Text>
                {drift.preferenceChanged ? (
                  <Pill label="RECONSIDERATION RECOMMENDED" tone="accent" />
                ) : null}

                <View style={styles.twoCol}>
                  <TextInput
                    value={
                      actualCostDraft[mon.id] ??
                      (mon.actuals.recurringMonthlyCost !== undefined
                        ? String(mon.actuals.recurringMonthlyCost)
                        : '')
                    }
                    onChangeText={(v) =>
                      setActualCostDraft((s) => ({ ...s, [mon.id]: v }))
                    }
                    keyboardType="numeric"
                    placeholder="Actual monthly cost"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      styles.flex1,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.bg,
                      },
                    ]}
                  />
                  <TextInput
                    value={
                      actualBenefitDraft[mon.id] ??
                      (mon.actuals.expectedMonthlyBenefit !== undefined
                        ? String(mon.actuals.expectedMonthlyBenefit)
                        : '')
                    }
                    onChangeText={(v) =>
                      setActualBenefitDraft((s) => ({ ...s, [mon.id]: v }))
                    }
                    keyboardType="numeric"
                    placeholder="Actual monthly benefit"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.input,
                      styles.flex1,
                      {
                        color: colors.text,
                        borderColor: colors.border,
                        backgroundColor: colors.bg,
                      },
                    ]}
                  />
                </View>

                <Button
                  label="Update Actuals & Check Drift"
                  variant="secondary"
                  onPress={() => {
                    const cRaw = actualCostDraft[mon.id];
                    const bRaw = actualBenefitDraft[mon.id];
                    radar.updateDecisionActuals(mon.id, {
                      recurringMonthlyCost:
                        cRaw !== undefined && cRaw.trim() !== ''
                          ? Math.max(0, Number(cRaw) || 0)
                          : mon.actuals.recurringMonthlyCost,
                      expectedMonthlyBenefit:
                        bRaw !== undefined && bRaw.trim() !== ''
                          ? Math.max(0, Number(bRaw) || 0)
                          : mon.actuals.expectedMonthlyBenefit,
                    });
                    radar.refreshOpportunities(sources, locale);
                  }}
                />
                {mon.sourceKind === 'studio' && drift.hasActuals ? (
                  <Button
                    label="Approve & Apply to Original Studio"
                    onPress={() => {
                      const studio = studios.find((s) => s.id === mon.sourceId);
                      if (!studio) return;
                      let updated = studio;
                      if (mon.actuals.recurringMonthlyCost !== undefined) {
                        updated = applyApprovedStudioUpdate(
                          updated,
                          'recurringMonthlyCost',
                          mon.actuals.recurringMonthlyCost,
                          'Approved from Opportunity Radar observation',
                        );
                      }
                      if (mon.actuals.expectedMonthlyBenefit !== undefined) {
                        updated = applyApprovedStudioUpdate(
                          updated,
                          'expectedMonthlyBenefit',
                          mon.actuals.expectedMonthlyBenefit,
                          'Approved from Opportunity Radar observation',
                        );
                      }
                      upsertWorkspace(updated);
                    }}
                  />
                ) : null}
              </Card>
            );
          })}
        </View>
      ) : null}

      {tab === 'watchlist' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Add Product to Watchlist
            </Text>
            <View style={styles.rowBetween}>
              <TextInput
                value={wlUrl}
                onChangeText={setWlUrl}
                placeholder="Product URL (optional)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.flex1,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <Button
                label="Scan URL"
                variant="secondary"
                onPress={handleParseWatchlistUrl}
              />
            </View>
            <TextInput
              value={wlName}
              onChangeText={setWlName}
              placeholder="Product name"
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
            <TextInput
              value={wlMerchant}
              onChangeText={setWlMerchant}
              placeholder="Merchant (e.g., Amazon, Best Buy)"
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
            <View style={styles.twoCol}>
              <TextInput
                value={wlCurrent}
                onChangeText={setWlCurrent}
                keyboardType="numeric"
                placeholder={`Observed price (${currency})`}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.flex1,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <TextInput
                value={wlTarget}
                onChangeText={setWlTarget}
                keyboardType="numeric"
                placeholder={`Target price (${currency})`}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.flex1,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </View>
            <Button
              label="Add to Watchlist"
              onPress={handleAddWatchlist}
              icon={<Plus size={15} color={colors.onPrimary} />}
            />
          </Card>

          {radar.watchlists.map((wl) => (
            <Card key={wl.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flex1}>
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text, fontFamily: typography.fonts.bold },
                    ]}
                  >
                    {wl.name}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {wl.merchant} · Target:{' '}
                    {formatMoney(wl.targetPrice, wl.currency, locale)}
                    {wl.paused ? ' · PAUSED' : ''}
                  </Text>
                </View>
                <Pressable
                  onPress={() => radar.toggleWatchlistPaused(wl.id)}
                  accessibilityLabel="Pause or resume watchlist"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  {wl.paused ? (
                    <Play size={14} color={colors.text} />
                  ) : (
                    <Pause size={14} color={colors.text} />
                  )}
                </Pressable>
                <Pressable
                  onPress={() => radar.removeWatchlist(wl.id)}
                  accessibilityLabel={`Remove ${wl.name}`}
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Trash2 size={14} color={colors.danger} />
                </Pressable>
              </View>

              <RadarPriceChart item={wl} locale={locale} />

              <View style={styles.rowBetween}>
                <TextInput
                  value={newObsPrice[wl.id] ?? ''}
                  onChangeText={(v) =>
                    setNewObsPrice((s) => ({ ...s, [wl.id]: v }))
                  }
                  keyboardType="numeric"
                  placeholder="Record observed price"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    styles.flex1,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
                <Button
                  label="Log Price"
                  variant="secondary"
                  onPress={() => {
                    const p = Number(newObsPrice[wl.id]);
                    if (!Number.isFinite(p) || p < 0) return;
                    radar.recordWatchlistPrice(
                      wl.id,
                      p,
                      `${wl.merchant} (user observation)`,
                      'user_entered',
                    );
                    setNewObsPrice((s) => ({ ...s, [wl.id]: '' }));
                    radar.refreshOpportunities(sources, locale);
                  }}
                />
              </View>
            </Card>
          ))}
        </View>
      ) : null}

      {tab === 'recurring' ? (
        <View style={styles.body}>
          <Card style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              Add Recurring Expense
            </Text>
            <TextInput
              value={recName}
              onChangeText={setRecName}
              placeholder="Service name (e.g., Cloud Storage, Gym)"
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
            <View style={styles.twoCol}>
              <TextInput
                value={recAmount}
                onChangeText={setRecAmount}
                keyboardType="numeric"
                placeholder={`Amount (${currency})`}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.flex1,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
              <TextInput
                value={recDate}
                onChangeText={setRecDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.flex1,
                  {
                    color: colors.text,
                    borderColor: colors.border,
                    backgroundColor: colors.bg,
                  },
                ]}
              />
            </View>
            <SegmentedControl
              options={[
                { label: 'Monthly', value: 'monthly' },
                { label: 'Annual', value: 'annual' },
              ]}
              value={recFreq}
              onChange={setRecFreq}
              accessibilityLabel="Recurring billing frequency"
            />
            <Button
              label="Add Recurring Expense"
              onPress={handleAddRecurring}
              icon={<Plus size={15} color={colors.onPrimary} />}
            />
          </Card>

          {radar.recurringExpenses.map((rec) => (
            <Card key={rec.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={styles.flex1}>
                  <Text
                    style={[
                      styles.cardTitle,
                      { color: colors.text, fontFamily: typography.fonts.bold },
                    ]}
                  >
                    {rec.serviceName}
                  </Text>
                  <Text style={[styles.meta, { color: colors.textMuted }]}>
                    {formatMoney(rec.amount, rec.currency, locale)}/{rec.frequency}{' '}
                    ({formatMoney(computeAnnualizedCost(rec), rec.currency, locale)}
                    /yr) · Renews {rec.nextRenewalDate}
                  </Text>
                </View>
                <Pressable
                  onPress={() => radar.removeRecurringExpense(rec.id)}
                  accessibilityLabel={`Remove ${rec.serviceName}`}
                >
                  <Trash2 size={16} color={colors.danger} />
                </Pressable>
              </View>
              <View style={styles.rowBetween}>
                <TextInput
                  value={recRateUpdate[rec.id] ?? ''}
                  onChangeText={(v) =>
                    setRecRateUpdate((s) => ({ ...s, [rec.id]: v }))
                  }
                  keyboardType="numeric"
                  placeholder="New rate if price changed"
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.input,
                    styles.flex1,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.bg,
                    },
                  ]}
                />
                <Button
                  label="Update Rate"
                  variant="secondary"
                  onPress={() => {
                    const nextAmt = Number(recRateUpdate[rec.id]);
                    if (!Number.isFinite(nextAmt) || nextAmt < 0) return;
                    radar.updateRecurringAmount(rec.id, nextAmt);
                    setRecRateUpdate((s) => ({ ...s, [rec.id]: '' }));
                    radar.refreshOpportunities(sources, locale);
                  }}
                />
              </View>
            </Card>
          ))}

          <Card style={styles.card}>
            <View style={styles.linkRow}>
              <Bell size={16} color={colors.primary} />
              <Text
                style={[
                  styles.cardTitle,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                Notification & Monitoring Preferences
              </Text>
            </View>
            <MechanicalToggle
              label="Pause all Radar monitoring"
              value={radar.notificationPrefs.monitoringPaused}
              onChange={(monitoringPaused) =>
                radar.updateNotificationPrefs({ monitoringPaused })
              }
            />
            <MechanicalToggle
              label="Price target alerts"
              value={radar.notificationPrefs.priceTargetAlerts}
              onChange={(priceTargetAlerts) =>
                radar.updateNotificationPrefs({ priceTargetAlerts })
              }
            />
            <MechanicalToggle
              label="Upcoming renewal reminders"
              value={radar.notificationPrefs.renewalReminders}
              onChange={(renewalReminders) =>
                radar.updateNotificationPrefs({ renewalReminders })
              }
            />
            <MechanicalToggle
              label="Decision drift alerts"
              value={radar.notificationPrefs.driftAlerts}
              onChange={(driftAlerts) =>
                radar.updateNotificationPrefs({ driftAlerts })
              }
            />
            <Button
              label="Export Radar JSON Backup"
              variant="secondary"
              onPress={handleExportRadar}
              icon={<Share2 size={15} color={colors.text} />}
            />
            {exportMsg ? (
              <Text style={[styles.note, { color: colors.success }]}>
                {exportMsg}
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
  summaryCard: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  summaryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  summaryTag: {
    fontSize: 11,
    letterSpacing: 1,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  kpiBox: {
    flex: 1,
    gap: 2,
  },
  kpiVal: {
    fontSize: typography.sizes.xl,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  kpiLbl: {
    fontSize: 11,
  },
  limitationNote: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  tabsWrap: {
    marginBottom: spacing[4],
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
  meta: {
    fontSize: 11,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.sizes.sm,
  },
  filterWrap: {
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
    fontSize: 11,
  },
  oppTop: {
    flexDirection: 'row',
    gap: spacing[2],
    flexWrap: 'wrap',
  },
  oppActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing[2],
  },
  rowName: {
    flex: 1,
    fontSize: typography.sizes.sm,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  flex1: {
    flex: 1,
  },
  iconBtn: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
  },
});
