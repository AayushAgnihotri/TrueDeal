import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Car,
  Compass,
  GitCompare,
  Home,
  Laptop,
  Layers,
  Map as MapIcon,
  Repeat,
  Scale,
  ScanLine,
  ShoppingBag,
  Zap,
} from 'lucide-react-native';
import {
  Button,
  EmptyState,
  Pill,
  Screen,
} from '@/src/components';
import {
  dsTypography,
  EditorialHeader,
  InstrumentPanel,
  InteractiveDecisionInstrument,
  MetricTile,
  ResponsiveGrid,
} from '@/src/design-system';
import { en } from '@/src/i18n/en';
import { useSyncStore } from '@/src/services/sync';
import { HistoryItem } from '@/src/services/storage';
import { useAuthStore } from '@/src/store/authStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { useInputsStore } from '@/src/store/inputsStore';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { layout, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const TEMPLATE_INDEX = [
  {
    num: '01',
    module: 'TrueCost',
    label: en.templates.device.title,
    hint: 'Phone, laptop, tablet',
    route: '/truecost/device' as const,
    icon: Laptop,
  },
  {
    num: '02',
    module: 'TrueCost',
    label: en.templates.appliance.title,
    hint: 'kWh energy & tariff',
    route: '/truecost/appliance' as const,
    icon: Zap,
  },
  {
    num: '03',
    module: 'TrueCost',
    label: en.templates.subscription.title,
    hint: 'Hikes & unused months',
    route: '/truecost/subscription' as const,
    icon: Repeat,
  },
  {
    num: '04',
    module: 'BetterDeal',
    label: en.templates.compareProduct.title,
    hint: 'Upfront vs running cost',
    route: '/betterdeal/product' as const,
    icon: ShoppingBag,
  },
  {
    num: '05',
    module: 'BetterDeal',
    label: en.templates.compareSubscription.title,
    hint: 'Monthly vs annual',
    route: '/betterdeal/subscription' as const,
    icon: Scale,
  },
  {
    num: '06',
    module: 'BetterDeal',
    label: en.templates.job.title,
    hint: 'Pay vs commute & time',
    route: '/betterdeal/job' as const,
    icon: Briefcase,
  },
  {
    num: '07',
    module: 'TrueCost',
    label: en.templates.car.title,
    hint: 'Fuel, insurance & resale',
    route: '/truecost/car' as const,
    icon: Car,
  },
  {
    num: '08',
    module: 'BetterDeal',
    label: en.templates.rentVsBuy.title,
    hint: 'Rent hikes vs equity',
    route: '/betterdeal/rent-vs-buy' as const,
    icon: Home,
  },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const isDesktop = width >= layout.desktopBreakpoint;

  const authMode = useAuthStore((s) => s.mode);
  const { lastSyncedAt, pendingCount, conflictCount } = useSyncStore();
  const { items } = useHistoryStore();
  const studios = useStudioStore((s) => s.workspaces);
  const twins = useTwinStore((s) => s.simulations);
  const lifeMaps = useLifeMapStore((s) => s.lifeMaps);
  const opportunities = useRadarStore((s) => s.opportunities);
  const { setActiveDraft } = useInputsStore();

  const recentItems = [...items]
    .sort((a, b) =>
      Boolean(a.pinned) === Boolean(b.pinned) ? 0 : a.pinned ? -1 : 1,
    )
    .slice(0, 3);

  const openSaved = (item: HistoryItem) => {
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

  const truthfulnessLabel =
    authMode !== 'authenticated'
      ? 'Guest mode · Your work stays on this device'
      : lastSyncedAt
        ? `Synchronized · ${lastSyncedAt.slice(0, 16).replace('T', ' ')}`
        : 'Account ready · Local data migration available';

  const openRadarCount = opportunities.filter(
    (o) => o.status === 'new' || o.status === 'action_required',
  ).length;

  return (
    <Screen>
      {/* Asymmetric Editorial Hero */}
      <View style={[styles.heroGrid, isDesktop && styles.heroGridDesktop]}>
        <View style={[styles.heroCopyCol, isDesktop && styles.heroCopyColDesktop]}>
          <View style={styles.eyebrowRow}>
            <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
              TRUEDEAL · THE ART OF BETTER DECISIONS
            </Text>
          </View>

          <Text
            style={[
              isDesktop
                ? dsTypography.displayOversized
                : dsTypography.editorialTitle,
              { color: colors.text },
            ]}
          >
            Think beyond the price tag.
          </Text>

          <Text
            style={[
              dsTypography.body,
              { color: colors.textMuted, maxWidth: 540 },
            ]}
          >
            Understand the full financial and time impact of your decisions.
            Scrub the horizon on the instrument to see how hidden upkeep flips
            an apparent bargain.
          </Text>

          <View style={styles.heroCtaRow}>
            <Button
              label="Start a Decision"
              onPress={() => router.push('/studio' as never)}
              icon={<ArrowRight size={16} color={colors.onPrimary} />}
            />
            <Button
              label="TrueCost"
              variant="secondary"
              onPress={() => router.push('/truecost' as never)}
            />
            <Button
              label="BetterDeal"
              variant="secondary"
              onPress={() => router.push('/betterdeal' as never)}
              icon={<GitCompare size={15} color={colors.text} />}
            />
            <Button
              label="Scanner"
              variant="ghost"
              onPress={() => router.push('/discover' as never)}
              icon={<ScanLine size={15} color={colors.text} />}
            />
          </View>

          <Pressable
            onPress={() =>
              router.push(
                (authMode === 'authenticated'
                  ? lastSyncedAt
                    ? '/sync'
                    : '/migrate'
                  : '/auth') as never,
              )
            }
          >
            <Pill
              label={truthfulnessLabel}
              tone={conflictCount > 0 ? 'accent' : 'neutral'}
            />
          </Pressable>
        </View>

        <View style={[styles.heroVisualCol, isDesktop && styles.heroVisualColDesktop]}>
          <InteractiveDecisionInstrument
            onOpenBetterDeal={() => router.push('/betterdeal/product' as never)}
            onOpenStudio={() => router.push('/studio' as never)}
          />
        </View>
      </View>

      <View style={[styles.rule, { backgroundColor: colors.border }]} />

      {/* Asymmetric Module Showcases */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="DECISION LABORATORIES"
          title="Built for high-stakes trade-offs"
          subtitle="Four connected workspaces powered by deterministic math and your personal context."
        />

        <ResponsiveGrid columnsDesktop={2} columnsTablet={2}>
          <Pressable
            onPress={() => router.push('/studio' as never)}
            accessibilityRole="button"
            accessibilityLabel="Decision Studio"
            style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1 }]}
          >
            <InstrumentPanel tone="instrument" accentBar="amber" style={styles.suitePanel}>
              <View style={styles.suiteTop}>
                <View style={styles.suiteTagRow}>
                  <Layers size={16} color={colors.accent} />
                  <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
                    01 · DECISION STUDIO
                  </Text>
                </View>
                <Text style={[dsTypography.caption, { color: colors.textMutedOnInstrument }]}>
                  {studios.length} active
                </Text>
              </View>
              <Text style={[dsTypography.editorialTitle, { color: colors.textOnInstrument }]}>
                Weigh priorities without guesswork.
              </Text>
              <Text style={[dsTypography.body, { color: colors.textMutedOnInstrument }]}>
                Compare up to five alternatives across financial impact, time
                cost, risk, and reversibility — and compute exact decision flip
                points.
              </Text>
              <View style={styles.suiteFooter}>
                <Text style={[dsTypography.caption, { color: colors.accent }]}>
                  Open Decision Studio
                </Text>
                <ArrowUpRight size={15} color={colors.accent} />
              </View>
            </InstrumentPanel>
          </Pressable>

          <Pressable
            onPress={() => router.push('/twin' as never)}
            accessibilityRole="button"
            accessibilityLabel="Decision Twin"
            style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1 }]}
          >
            <InstrumentPanel tone="editorial" accentBar="emerald" style={styles.suitePanel}>
              <View style={styles.suiteTop}>
                <View style={styles.suiteTagRow}>
                  <Activity size={16} color={colors.success} />
                  <Text style={[dsTypography.eyebrow, { color: colors.success }]}>
                    02 · DECISION TWIN
                  </Text>
                </View>
                <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                  {twins.length} simulations
                </Text>
              </View>
              <Text style={[dsTypography.editorialTitle, { color: colors.text }]}>
                Simulate 1 to 10 years of cash flow.
              </Text>
              <Text style={[dsTypography.body, { color: colors.textMuted }]}>
                Layer overlapping life events, salary shifts, rent hikes, and
                stress tests onto your baseline to see when choices pay off.
              </Text>
              <View style={styles.suiteFooter}>
                <Text style={[dsTypography.caption, { color: colors.text }]}>
                  Open Decision Twin
                </Text>
                <ArrowUpRight size={15} color={colors.text} />
              </View>
            </InstrumentPanel>
          </Pressable>
        </ResponsiveGrid>

        <ResponsiveGrid columnsDesktop={2} columnsTablet={2}>
          <Pressable
            onPress={() => router.push('/lifemap' as never)}
            accessibilityRole="button"
            accessibilityLabel="LifeMap"
            style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1 }]}
          >
            <InstrumentPanel tone="editorial" style={styles.suitePanel}>
              <View style={styles.suiteTop}>
                <View style={styles.suiteTagRow}>
                  <MapIcon size={16} color={colors.text} />
                  <Text style={[dsTypography.eyebrow, { color: colors.textMuted }]}>
                    03 · LIFEMAP PORTFOLIO
                  </Text>
                </View>
                <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                  {lifeMaps.length} portfolios
                </Text>
              </View>
              <Text style={[dsTypography.sectionTitle, { color: colors.text }]}>
                Detect decision collisions before they happen.
              </Text>
              <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                Combine active commitments to track combined cash-flow pressure
                and savings runway.
              </Text>
            </InstrumentPanel>
          </Pressable>

          <Pressable
            onPress={() => router.push('/radar' as never)}
            accessibilityRole="button"
            accessibilityLabel="Opportunity Radar"
            style={({ pressed }) => [{ opacity: pressed ? 0.94 : 1 }]}
          >
            <InstrumentPanel tone="editorial" style={styles.suitePanel}>
              <View style={styles.suiteTop}>
                <View style={styles.suiteTagRow}>
                  <Compass size={16} color={colors.accent} />
                  <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
                    04 · OPPORTUNITY RADAR
                  </Text>
                </View>
                <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                  {openRadarCount} active alerts
                </Text>
              </View>
              <Text style={[dsTypography.sectionTitle, { color: colors.text }]}>
                Track price drops, renewals & assumption drift.
              </Text>
              <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                See which saved decision is affected when real-world costs
                change.
              </Text>
            </InstrumentPanel>
          </Pressable>
        </ResponsiveGrid>
      </View>

      {/* Live Workspace Telemetry */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="LIVE TELEMETRY"
          title="Your Decision Ledger"
          rightSlot={
            authMode === 'authenticated' && pendingCount > 0 ? (
              <Button
                label={`${pendingCount} Pending Sync`}
                variant="secondary"
                onPress={() => router.push('/sync' as never)}
              />
            ) : undefined
          }
        />
        <ResponsiveGrid columnsDesktop={4} columnsTablet={2}>
          <MetricTile
            label="Studio Decisions"
            value={String(studios.length)}
            hint="Multi-alternative models"
            tone="amber"
          />
          <MetricTile
            label="Twin Simulations"
            value={String(twins.length)}
            hint="Cash-flow & life events"
            tone="emerald"
          />
          <MetricTile
            label="LifeMap Portfolios"
            value={String(lifeMaps.length)}
            hint="Combined collision checks"
            tone="default"
          />
          <MetricTile
            label="Radar Alerts"
            value={String(openRadarCount)}
            hint="Active opportunities"
            tone={openRadarCount > 0 ? 'coral' : 'default'}
          />
        </ResponsiveGrid>
      </View>

      {/* Recent Decisions & Saved Calculations */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="CONTINUE WORKING"
          title="Recent Decisions & Calculations"
          rightSlot={
            items.length > 0 ? (
              <Button
                label="View All History"
                variant="ghost"
                onPress={() => router.push('/history')}
              />
            ) : undefined
          }
        />
        {recentItems.length === 0 ? (
          <EmptyState
            icon={<Layers size={22} color={colors.textMuted} />}
            title={en.home.recentEmptyTitle}
            body={en.home.recentEmptyBody}
            actionLabel="Start a Decision"
            onAction={() => router.push('/studio' as never)}
          />
        ) : (
          <ResponsiveGrid columnsDesktop={3} columnsTablet={2}>
            {recentItems.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openSaved(item)}
                accessibilityRole="button"
                style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}
              >
                <InstrumentPanel tone="editorial">
                  <View style={styles.suiteTop}>
                    <Pill
                      label={item.templateId.toUpperCase()}
                      tone="neutral"
                    />
                    <ArrowUpRight size={15} color={colors.textMuted} />
                  </View>
                  <Text
                    style={[dsTypography.sectionTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.optionAName}
                    {item.optionBName ? ` vs ${item.optionBName}` : ''}
                  </Text>
                  <Text
                    style={[dsTypography.caption, { color: colors.textMuted }]}
                    numberOfLines={2}
                  >
                    {item.resultSnapshot.headlineLabel}:{' '}
                    {item.resultSnapshot.headlineValue}
                  </Text>
                </InstrumentPanel>
              </Pressable>
            ))}
          </ResponsiveGrid>
        )}
      </View>

      {/* Eight Deterministic Calculators */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="DETERMINISTIC INSTRUMENTS"
          title="Eight Calibrated Calculators"
          subtitle="Instant ownership cost and head-to-head break-even analysis."
        />
        <ResponsiveGrid columnsDesktop={4} columnsTablet={2}>
          {TEMPLATE_INDEX.map((tpl) => {
            const IconComp = tpl.icon;
            return (
              <Pressable
                key={tpl.num}
                onPress={() => router.push(tpl.route)}
                accessibilityRole="button"
                accessibilityLabel={`${tpl.module}: ${tpl.label}`}
                style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}
              >
                <InstrumentPanel tone="editorial">
                  <View style={styles.suiteTop}>
                    <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
                      {tpl.num} · {tpl.module}
                    </Text>
                    <IconComp size={16} color={colors.text} />
                  </View>
                  <Text
                    style={{
                      color: colors.text,
                      fontFamily: typography.fonts.semibold,
                      fontSize: 16,
                    }}
                    numberOfLines={1}
                  >
                    {tpl.label}
                  </Text>
                  <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                    {tpl.hint}
                  </Text>
                </InstrumentPanel>
              </Pressable>
            );
          })}
        </ResponsiveGrid>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroGrid: {
    gap: spacing[6],
    marginBottom: spacing[8],
  },
  heroGridDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[8],
  },
  heroCopyCol: {
    width: '100%',
    gap: spacing[4],
    alignItems: 'flex-start',
  },
  heroCopyColDesktop: {
    flex: 1.05,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroVisualCol: {
    width: '100%',
  },
  heroVisualColDesktop: {
    flex: 1.15,
    minWidth: 300,
  },
  heroCtaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[1],
  },
  rule: {
    height: 1,
    width: '100%',
    marginBottom: spacing[8],
  },
  section: {
    gap: spacing[4],
    marginBottom: spacing[8],
  },
  suitePanel: {
    height: '100%',
  },
  suiteTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suiteTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  suiteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing[1],
  },
});
