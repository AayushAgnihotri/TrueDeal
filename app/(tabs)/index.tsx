import React, { useEffect } from 'react';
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
  Hero3DStage,
  Pill,
  Screen,
} from '@/src/components';
import {
  dsTypography,
  EditorialHeader,
  InstrumentPanel,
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
import { useSettingsStore } from '@/src/store/settingsStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const INTELLIGENCE_SUITES = [
  {
    code: 'STUDIO',
    title: 'Decision Studio',
    desc: 'Compare up to five alternatives with weighted priorities, scenarios, and flip points.',
    route: '/studio' as const,
    icon: Layers,
    accent: 'emerald' as const,
  },
  {
    code: 'TWIN',
    title: 'Decision Twin',
    desc: 'Simulate 1–10 year cash flow, life events, and stress tests against your baseline.',
    route: '/twin' as const,
    icon: Activity,
    accent: 'amber' as const,
  },
  {
    code: 'LIFEMAP',
    title: 'LifeMap Portfolio',
    desc: 'Combine active decisions to detect monthly cash-flow collisions and savings runway.',
    route: '/lifemap' as const,
    icon: MapIcon,
    accent: 'coral' as const,
  },
  {
    code: 'RADAR',
    title: 'Opportunity Radar',
    desc: 'Track watchlists, recurring renewals, and decision drift as assumptions change.',
    route: '/radar' as const,
    icon: Compass,
    accent: 'emerald' as const,
  },
];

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

  const { onboardingDone, hydrated } = useSettingsStore();
  const authMode = useAuthStore((s) => s.mode);
  const { lastSyncedAt, pendingCount, conflictCount } = useSyncStore();
  const { items } = useHistoryStore();
  const studios = useStudioStore((s) => s.workspaces);
  const twins = useTwinStore((s) => s.simulations);
  const lifeMaps = useLifeMapStore((s) => s.lifeMaps);
  const opportunities = useRadarStore((s) => s.opportunities);
  const { setActiveDraft } = useInputsStore();

  useEffect(() => {
    if (hydrated && !onboardingDone) {
      router.replace('/onboarding');
    }
  }, [hydrated, onboardingDone, router]);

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
        ? `Your decisions are synchronized · ${lastSyncedAt.slice(0, 16).replace('T', ' ')}`
        : 'Your account is ready · Local data migration is available';

  const openRadarCount = opportunities.filter(
    (o) => o.status === 'new' || o.status === 'action_required',
  ).length;

  return (
    <Screen>
      {/* Editorial Command Centre Hero */}
      <View style={[styles.heroGrid, isDesktop && styles.heroGridDesktop]}>
        <View style={styles.heroCopyCol}>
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

          <Text
            style={[
              isDesktop ? dsTypography.displayHero : dsTypography.editorialTitle,
              { color: colors.text },
            ]}
          >
            Think beyond the price tag.
          </Text>

          <Text style={[dsTypography.body, { color: colors.textMuted, maxWidth: 560 }]}>
            Understand the full impact of your decisions. Deterministic cost
            math, multi-year simulations, and decision flip points — calibrated
            in one instrument.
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
        </View>

        <View style={styles.heroVisualCol}>
          <Hero3DStage
            onSelectTrueCost={() => router.push('/truecost' as never)}
            onSelectBetterDeal={() => router.push('/betterdeal' as never)}
          />
        </View>
      </View>

      {/* Live Workspace Telemetry */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="WORKSPACE OVERVIEW"
          title="Live Decision Telemetry"
          subtitle="Real counts from your active local or synchronized workspaces."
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
            tone="emerald"
          />
          <MetricTile
            label="Twin Simulations"
            value={String(twins.length)}
            hint="Cash-flow & life events"
            tone="amber"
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

      {/* Intelligence Suite */}
      <View style={styles.section}>
        <EditorialHeader
          eyebrow="INTELLIGENCE SUITE"
          title="Decision Laboratories"
          subtitle="Move from single-item cost math to multi-year portfolio planning."
        />
        <ResponsiveGrid columnsDesktop={4} columnsTablet={2}>
          {INTELLIGENCE_SUITES.map((suite) => {
            const IconComp = suite.icon;
            return (
              <Pressable
                key={suite.code}
                onPress={() => router.push(suite.route as never)}
                accessibilityRole="button"
                accessibilityLabel={suite.title}
                style={({ pressed }) => [{ opacity: pressed ? 0.92 : 1 }]}
              >
                <InstrumentPanel accentBar={suite.accent} style={styles.suitePanel}>
                  <View style={styles.suiteTop}>
                    <View
                      style={[
                        styles.suiteIcon,
                        { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <IconComp size={18} color={colors.primary} />
                    </View>
                    <Text style={[dsTypography.eyebrow, { color: colors.textMuted }]}>
                      {suite.code}
                    </Text>
                  </View>
                  <Text style={[dsTypography.sectionTitle, { color: colors.text }]}>
                    {suite.title}
                  </Text>
                  <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                    {suite.desc}
                  </Text>
                  <View style={styles.suiteFooter}>
                    <Text
                      style={{
                        color: colors.primary,
                        fontFamily: typography.fonts.semibold,
                        fontSize: 13,
                      }}
                    >
                      Open Workspace
                    </Text>
                    <ArrowUpRight size={15} color={colors.primary} />
                  </View>
                </InstrumentPanel>
              </Pressable>
            );
          })}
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
                    <IconComp size={16} color={colors.primary} />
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
    flex: 1.15,
    gap: spacing[4],
    alignItems: 'flex-start',
  },
  heroVisualCol: {
    flex: 1,
    minWidth: 280,
  },
  heroCtaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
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
  suiteIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suiteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing[1],
  },
});
