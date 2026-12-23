import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Briefcase, Scale, ShoppingBag } from 'lucide-react-native';
import { Card, Screen, SectionHeader } from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const BETTERDEAL_TEMPLATES = [
  {
    id: 'product',
    title: en.templates.compareProduct.title,
    description: en.templates.compareProduct.description,
    example: en.templates.compareProduct.example,
    icon: ShoppingBag,
  },
  {
    id: 'subscription',
    title: en.templates.compareSubscription.title,
    description: en.templates.compareSubscription.description,
    example: en.templates.compareSubscription.example,
    icon: Scale,
  },
  {
    id: 'job',
    title: en.templates.job.title,
    description: en.templates.job.description,
    example: en.templates.job.example,
    icon: Briefcase,
  },
] as const;

export default function BetterDealPickerScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const isWide = width >= layout.tabletBreakpoint;

  return (
    <Screen>
      <SectionHeader
        title={en.templates.betterdealPickerTitle}
        subtitle={en.templates.betterdealPickerSubtitle}
      />

      <View style={[styles.grid, isWide && styles.gridWide]}>
        {BETTERDEAL_TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          return (
            <Card
              key={tpl.id}
              onPress={() => router.push(`/betterdeal/${tpl.id}`)}
              accessibilityLabel={tpl.title}
              style={isWide ? styles.cardWide : styles.card}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Icon size={20} color={colors.primary} />
                </View>
                <ArrowRight size={18} color={colors.textMuted} />
              </View>
              <Text
                style={[
                  styles.title,
                  { color: colors.text, fontFamily: typography.fonts.bold },
                ]}
              >
                {tpl.title}
              </Text>
              <Text
                style={[
                  styles.desc,
                  {
                    color: colors.textMuted,
                    fontFamily: typography.fonts.regular,
                  },
                ]}
              >
                {tpl.description}
              </Text>
              <Text
                style={[
                  styles.example,
                  { color: colors.primary, fontFamily: typography.fonts.medium },
                ]}
              >
                {tpl.example}
              </Text>
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: spacing[4],
  },
  gridWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  card: {
    gap: spacing[2],
  },
  cardWide: {
    flex: 1,
    minWidth: 260,
    gap: spacing[2],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
  },
  desc: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  example: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
