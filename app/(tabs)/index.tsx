import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Car,
  Clock,
  Home,
  Laptop,
  Repeat,
  Scale,
  ShoppingBag,
  Zap,
} from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  Hero3DStage,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { HistoryItem } from '@/src/services/storage';
import { useHistoryStore } from '@/src/store/historyStore';
import { useInputsStore } from '@/src/store/inputsStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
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
  const isWide = width >= layout.tabletBreakpoint;

  const { onboardingDone, hydrated } = useSettingsStore();
  const { items } = useHistoryStore();
  const { setActiveDraft } = useInputsStore();

  useEffect(() => {
    if (hydrated && !onboardingDone) {
      router.replace('/onboarding');
    }
  }, [hydrated, onboardingDone, router]);

  const recentItems = [...items]
    .sort((a, b) => (Boolean(a.pinned) === Boolean(b.pinned) ? 0 : a.pinned ? -1 : 1))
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

  return (
    <Screen>
      {/* Asymmetric Editorial Hero */}
      <View style={[styles.heroGrid, isDesktop && styles.heroGridDesktop]}>
        <View style={styles.heroCopyCol}>
          <Pill label={en.app.privacyBadge} tone="neutral" />
          <Text
            style={[
              styles.heroDisplay,
              {
                color: colors.text,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            Think beyond the price tag.
          </Text>
          <Text
            style={[
              styles.heroLead,
              {
                color: colors.textMuted,
                fontFamily: typography.fonts.regular,
              },
            ]}
          >
            Every purchase has a cost. Every decision has a trade-off. Find the
            difference.
          </Text>
          <View style={styles.heroCtas}>
            <Button
              label="Calculate TrueCost"
              onPress={() => router.push('/truecost')}
              icon={<ArrowRight size={16} color={colors.onPrimary} />}
            />
            <Button
              label="Compare BetterDeal"
              variant="secondary"
              onPress={() => router.push('/betterdeal')}
            />
            <Button
              label="Decision Studio"
              variant="secondary"
              onPress={() => router.push('/studio' as never)}
            />
            <Button
              label="Decision Twin"
              variant="secondary"
              onPress={() => router.push('/twin' as never)}
            />
            <Button
              label="LifeMap"
              variant="secondary"
              onPress={() => router.push('/lifemap' as never)}
            />
            <Button
              label="Opportunity Radar"
              variant="secondary"
              onPress={() => router.push('/radar' as never)}
            />
            <Button
              label="Decision Scanner"
              variant="ghost"
              onPress={() => router.push('/discover')}
            />
          </View>
        </View>

        <View style={isDesktop ? styles.heroStageDesktop : styles.heroStageMobile}>
          <Hero3DStage
            onSelectTrueCost={() => router.push('/truecost')}
            onSelectBetterDeal={() => router.push('/betterdeal')}
          />
        </View>
      </View>

      {/* Architectural Template Index */}
      <View style={[styles.section, { borderTopColor: colors.border }]}>
        <SectionHeader
          title="Decision Instruments"
          subtitle="Eight deterministic calculators. Zero accounts, zero servers."
        />
        <View style={[styles.indexGrid, isWide && styles.indexGridWide]}>
          {TEMPLATE_INDEX.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.route}
                onPress={() => router.push(item.route)}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}: ${item.hint}`}
                style={({ pressed }) => [
                  styles.indexRow,
                  isWide && styles.indexRowWide,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.9 : 1,
                    transform: pressed ? [{ translateY: 1 }] : undefined,
                  },
                ]}
              >
                <View style={styles.indexTop}>
                  <Text
                    style={[
                      styles.indexNum,
                      {
                        color: colors.textMuted,
                        fontFamily: typography.fonts.semibold,
                      },
                    ]}
                  >
                    {item.num} · {item.module.toUpperCase()}
                  </Text>
                  <ArrowUpRight size={16} color={colors.textMuted} />
                </View>
                <View style={styles.indexMain}>
                  <View
                    style={[
                      styles.indexIcon,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <Icon size={18} color={colors.primary} />
                  </View>
                  <View style={styles.indexTextCol}>
                    <Text
                      style={[
                        styles.indexTitle,
                        { color: colors.text, fontFamily: typography.fonts.semibold },
                      ]}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[
                        styles.indexHint,
                        {
                          color: colors.textMuted,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      {item.hint}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Pinned & Recent Saved Calculations */}
      <View style={[styles.section, { borderTopColor: colors.border }]}>
        <SectionHeader
          title="Pinned & Recent"
          action={
            items.length > 3 ? (
              <Button
                label="View all"
                variant="ghost"
                onPress={() => router.push('/history')}
              />
            ) : undefined
          }
        />
        {recentItems.length === 0 ? (
          <EmptyState
            icon={<Clock size={22} color={colors.textMuted} />}
            title={en.home.recentEmptyTitle}
            body={en.home.recentEmptyBody}
          />
        ) : (
          <View style={styles.recentStack}>
            {recentItems.map((item) => (
              <Card
                key={item.id}
                onPress={() => openSaved(item)}
                style={styles.recentCard}
              >
                <View style={styles.recentRow}>
                  <View style={styles.recentLeft}>
                    <Text
                      style={[
                        styles.recentTitle,
                        {
                          color: colors.text,
                          fontFamily: typography.fonts.semibold,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.recentSub,
                        {
                          color: colors.primary,
                          fontFamily: typography.fonts.medium,
                        },
                      ]}
                    >
                      {item.resultSnapshot.headlineLabel}:{' '}
                      {item.resultSnapshot.headlineValue}
                    </Text>
                  </View>
                  <ArrowRight size={16} color={colors.textMuted} />
                </View>
              </Card>
            ))}
          </View>
        )}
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
    gap: spacing[8],
  },
  heroCopyCol: {
    flex: 1,
    gap: spacing[3],
  },
  heroDisplay: {
    fontSize: typography.sizes.hero,
    lineHeight: typography.lineHeights.hero,
    letterSpacing: typography.tracking.tight,
  },
  heroLead: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
    maxWidth: 460,
  },
  heroCtas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginTop: spacing[2],
  },
  heroStageDesktop: {
    flex: 1.15,
  },
  heroStageMobile: {
    width: '100%',
  },
  section: {
    borderTopWidth: 1,
    paddingTop: spacing[6],
    marginBottom: spacing[8],
  },
  indexGrid: {
    gap: spacing[3],
  },
  indexGridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  indexRow: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[3],
  },
  indexRowWide: {
    width: '48.8%',
  },
  indexTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  indexNum: {
    fontSize: 11,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  indexMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  indexIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexTextCol: {
    flex: 1,
    gap: 2,
  },
  indexTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  indexHint: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  recentStack: {
    gap: spacing[2],
  },
  recentCard: {
    paddingVertical: spacing[3],
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  recentLeft: {
    flex: 1,
    gap: 2,
  },
  recentTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  recentSub: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
