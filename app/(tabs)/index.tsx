import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Briefcase,
  Calculator,
  Clock,
  Laptop,
  Repeat,
  Scale,
  ShoppingBag,
  Zap,
} from 'lucide-react-native';
import {
  Card,
  EmptyState,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const POPULAR_CHIPS = [
  {
    label: en.templates.device.title,
    route: '/truecost/device' as const,
    icon: Laptop,
  },
  {
    label: en.templates.appliance.title,
    route: '/truecost/appliance' as const,
    icon: Zap,
  },
  {
    label: en.templates.subscription.title,
    route: '/truecost/subscription' as const,
    icon: Repeat,
  },
  {
    label: en.templates.compareProduct.title,
    route: '/betterdeal/product' as const,
    icon: ShoppingBag,
  },
  {
    label: en.templates.compareSubscription.title,
    route: '/betterdeal/subscription' as const,
    icon: Scale,
  },
  {
    label: en.templates.job.title,
    route: '/betterdeal/job' as const,
    icon: Briefcase,
  },
];

export default function HomeScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const isWide = width >= layout.tabletBreakpoint;

  return (
    <Screen>
      <View style={styles.hero}>
        <Pill label={en.app.privacyBadge} tone="primary" />
        <Text
          style={[
            styles.greeting,
            { color: colors.text, fontFamily: typography.fonts.bold },
          ]}
        >
          {en.home.greeting}
        </Text>
        <Text
          style={[
            styles.subtitle,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {en.home.subtitle}
        </Text>
      </View>

      <View style={[styles.moduleGrid, isWide && styles.moduleGridWide]}>
        <Card
          onPress={() => router.push('/truecost')}
          accessibilityLabel={en.home.trueCostTitle}
          style={styles.moduleCard}
        >
          <View style={styles.moduleHeader}>
            <View
              style={[
                styles.moduleIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Calculator size={22} color={colors.primary} />
            </View>
            <ArrowRight size={18} color={colors.textMuted} />
          </View>
          <Text
            style={[
              styles.moduleTitle,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {en.home.trueCostTitle}
          </Text>
          <Text
            style={[
              styles.moduleDesc,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.home.trueCostDesc}
          </Text>
          <Text
            style={[
              styles.moduleExample,
              { color: colors.primary, fontFamily: typography.fonts.medium },
            ]}
          >
            {en.home.trueCostExample}
          </Text>
        </Card>

        <Card
          onPress={() => router.push('/betterdeal')}
          accessibilityLabel={en.home.betterDealTitle}
          style={styles.moduleCard}
        >
          <View style={styles.moduleHeader}>
            <View
              style={[
                styles.moduleIcon,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Scale size={22} color={colors.primary} />
            </View>
            <ArrowRight size={18} color={colors.textMuted} />
          </View>
          <Text
            style={[
              styles.moduleTitle,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {en.home.betterDealTitle}
          </Text>
          <Text
            style={[
              styles.moduleDesc,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.home.betterDealDesc}
          </Text>
          <Text
            style={[
              styles.moduleExample,
              { color: colors.primary, fontFamily: typography.fonts.medium },
            ]}
          >
            {en.home.betterDealExample}
          </Text>
        </Card>
      </View>

      <View style={styles.section}>
        <SectionHeader title={en.home.popularTitle} />
        <View style={styles.chipsWrap}>
          {POPULAR_CHIPS.map((chip) => {
            const Icon = chip.icon;
            return (
              <Pressable
                key={chip.route}
                onPress={() => router.push(chip.route)}
                accessibilityRole="button"
                accessibilityLabel={chip.label}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Icon size={16} color={colors.primary} />
                <Text
                  style={[
                    styles.chipText,
                    { color: colors.text, fontFamily: typography.fonts.medium },
                  ]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <SectionHeader title={en.home.recentTitle} />
        <EmptyState
          icon={<Clock size={22} color={colors.textMuted} />}
          title={en.home.recentEmptyTitle}
          body={en.home.recentEmptyBody}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing[2],
    marginBottom: spacing[6],
  },
  greeting: {
    fontSize: typography.sizes['2xl'],
    lineHeight: typography.lineHeights['2xl'],
  },
  subtitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  moduleGrid: {
    gap: spacing[4],
    marginBottom: spacing[6],
  },
  moduleGridWide: {
    flexDirection: 'row',
  },
  moduleCard: {
    flex: 1,
    gap: spacing[2],
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[1],
  },
  moduleIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleTitle: {
    fontSize: typography.sizes.xl,
    lineHeight: typography.lineHeights.xl,
  },
  moduleDesc: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  moduleExample: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
    marginTop: spacing[1],
  },
  section: {
    marginBottom: spacing[6],
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  chip: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  chipText: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
