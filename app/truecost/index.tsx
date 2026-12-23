import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Laptop, Repeat, Zap } from 'lucide-react-native';
import { Card, Screen, SectionHeader } from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const TRUECOST_TEMPLATES = [
  {
    id: 'device',
    title: en.templates.device.title,
    description: en.templates.device.description,
    example: en.templates.device.example,
    icon: Laptop,
  },
  {
    id: 'appliance',
    title: en.templates.appliance.title,
    description: en.templates.appliance.description,
    example: en.templates.appliance.example,
    icon: Zap,
  },
  {
    id: 'subscription',
    title: en.templates.subscription.title,
    description: en.templates.subscription.description,
    example: en.templates.subscription.example,
    icon: Repeat,
  },
] as const;

export default function TrueCostPickerScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const isWide = width >= layout.tabletBreakpoint;

  return (
    <Screen>
      <SectionHeader
        title={en.templates.truecostPickerTitle}
        subtitle={en.templates.truecostPickerSubtitle}
      />

      <View style={[styles.grid, isWide && styles.gridWide]}>
        {TRUECOST_TEMPLATES.map((tpl) => {
          const Icon = tpl.icon;
          return (
            <Card
              key={tpl.id}
              onPress={() => router.push(`/truecost/${tpl.id}`)}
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
