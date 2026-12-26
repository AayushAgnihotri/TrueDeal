import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Briefcase,
  Home,
  Layers,
  Scale,
  ShoppingBag,
  Wrench,
} from 'lucide-react-native';
import { Button, Card, Pill, Screen, SectionHeader } from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface BetterDealModel {
  id:
    | 'product'
    | 'subscription'
    | 'job'
    | 'rent-vs-buy'
    | 'repair-vs-replace'
    | 'buy-rent-lease';
  num: string;
  title: string;
  description: string;
  icon: typeof ShoppingBag;
  sideA: string;
  sideB: string;
  flipMetric: string;
  tiltDeg: string;
}

const BETTERDEAL_MODELS: BetterDealModel[] = [
  {
    id: 'product',
    num: '01',
    title: en.templates.compareProduct.title,
    description: en.templates.compareProduct.description,
    icon: ShoppingBag,
    sideA: 'Lower sticker · Higher upkeep',
    sideB: 'Higher sticker · Lower upkeep',
    flipMetric: 'Break-even month + end resale',
    tiltDeg: '-4deg',
  },
  {
    id: 'subscription',
    num: '02',
    title: en.templates.compareSubscription.title,
    description: en.templates.compareSubscription.description,
    icon: Scale,
    sideA: 'Monthly flexibility',
    sideB: 'Annual commitment',
    flipMetric: 'Minimum months to pay off',
    tiltDeg: '4deg',
  },
  {
    id: 'job',
    num: '03',
    title: en.templates.job.title,
    description: en.templates.job.description,
    icon: Briefcase,
    sideA: 'Higher net pay · Long commute',
    sideB: 'Lower pay · Reclaimed hours',
    flipMetric: 'Value-of-time threshold (/hr)',
    tiltDeg: '-5deg',
  },
  {
    id: 'rent-vs-buy',
    num: '04',
    title: en.templates.rentVsBuy.title,
    description: en.templates.rentVsBuy.description,
    icon: Home,
    sideA: 'Monthly rent + annual hikes',
    sideB: 'Mortgage + upkeep − home equity',
    flipMetric: 'Net cost break-even month',
    tiltDeg: '4deg',
  },
  {
    id: 'repair-vs-replace',
    num: '05',
    title: en.templates.repairVsReplace.title,
    description: en.templates.repairVsReplace.description,
    icon: Wrench,
    sideA: 'Repair bill + upkeep + gap risk',
    sideB: 'New price − trade-in − life left',
    flipMetric: 'Net cost over target horizon',
    tiltDeg: '-3deg',
  },
  {
    id: 'buy-rent-lease',
    num: '06',
    title: en.templates.buyRentLease.title,
    description: en.templates.buyRentLease.description,
    icon: Layers,
    sideA: 'Buy (upfront − resale)',
    sideB: 'Rent vs Lease (3-way rank)',
    flipMetric: '1st / 2nd / 3rd net cost rank',
    tiltDeg: '3deg',
  },
];

export default function BetterDealPickerScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [selectedId, setSelectedId] =
    useState<BetterDealModel['id']>('product');

  const isDesktop = width >= layout.tabletBreakpoint;
  const active =
    BETTERDEAL_MODELS.find((m) => m.id === selectedId) ?? BETTERDEAL_MODELS[0];

  return (
    <Screen>
      <View style={styles.headerWrap}>
        <Pill label="02 · COMPARISON ENGINE" tone="neutral" />
        <SectionHeader
          title={en.templates.betterdealPickerTitle}
          subtitle="Select a decision surface to preview how two competing options balance."
        />
      </View>

      <View style={[styles.split, isDesktop && styles.splitDesktop]}>
        <View style={[styles.rail, isDesktop && styles.railDesktop]}>
          {BETTERDEAL_MODELS.map((tpl) => {
            const Icon = tpl.icon;
            const selected = tpl.id === selectedId;
            return (
              <Pressable
                key={tpl.id}
                onPress={() => setSelectedId(tpl.id)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={tpl.title}
                style={({ pressed }) => [
                  styles.railItem,
                  {
                    backgroundColor: selected
                      ? colors.surfaceInstrument
                      : colors.surface,
                    borderColor: selected
                      ? colors.metallicBorder
                      : colors.border,
                    transform: pressed ? [{ translateY: 1 }] : undefined,
                  },
                ]}
              >
                <View style={styles.railTop}>
                  <Text
                    style={[
                      styles.railNum,
                      {
                        color: selected ? colors.accent : colors.textMuted,
                        fontFamily: typography.fonts.semibold,
                      },
                    ]}
                  >
                    {tpl.num}
                  </Text>
                  <Icon
                    size={18}
                    color={
                      selected ? colors.textOnInstrument : colors.primary
                    }
                  />
                </View>
                <Text
                  style={[
                    styles.railTitle,
                    {
                      color: selected ? colors.textOnInstrument : colors.text,
                      fontFamily: typography.fonts.bold,
                    },
                  ]}
                >
                  {tpl.title}
                </Text>
                <Text
                  style={[
                    styles.railDesc,
                    {
                      color: selected
                        ? colors.textMutedOnInstrument
                        : colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {tpl.description}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Interactive Decision Surface */}
        <Card variant="instrument" style={styles.surfaceStage}>
          <Text
            style={[
              styles.stageTag,
              {
                color: colors.accent,
                fontFamily: typography.fonts.semibold,
              },
            ]}
          >
            DECISION SURFACE · {active.title.toUpperCase()}
          </Text>

          <View style={styles.competingRow}>
            <View
              style={[
                styles.competingSlab,
                { backgroundColor: '#1E2220', borderColor: '#3B413D' },
              ]}
            >
              <Text
                style={[
                  styles.slabCode,
                  { color: colors.metallic, fontFamily: typography.fonts.semibold },
                ]}
              >
                OPTION A
              </Text>
              <Text
                style={[
                  styles.slabDesc,
                  {
                    color: colors.textOnInstrument,
                    fontFamily: typography.fonts.medium,
                  },
                ]}
              >
                {active.sideA}
              </Text>
            </View>

            <View
              style={[
                styles.competingSlab,
                { backgroundColor: '#1E2220', borderColor: colors.accent },
              ]}
            >
              <Text
                style={[
                  styles.slabCode,
                  { color: colors.accent, fontFamily: typography.fonts.semibold },
                ]}
              >
                OPTION B
              </Text>
              <Text
                style={[
                  styles.slabDesc,
                  {
                    color: colors.textOnInstrument,
                    fontFamily: typography.fonts.medium,
                  },
                ]}
              >
                {active.sideB}
              </Text>
            </View>
          </View>

          <View style={styles.fulcrumBox}>
            <View
              style={[
                styles.beam,
                {
                  backgroundColor: colors.textOnInstrument,
                  transform: [{ rotate: active.tiltDeg }],
                },
              ]}
            >
              <View
                style={[styles.beamCap, { backgroundColor: colors.metallic }]}
              />
              <View
                style={[styles.beamCap, { backgroundColor: colors.accent }]}
              />
            </View>
            <View
              style={[
                styles.pivot,
                { borderBottomColor: colors.primary },
              ]}
            />
            <Text
              style={[
                styles.flipLabel,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.medium,
                },
              ]}
            >
              Flip point calculated: {active.flipMetric}
            </Text>
          </View>

          <Button
            label={`Compare ${active.title}`}
            fullWidth
            onPress={() => router.push(`/betterdeal/${active.id}`)}
            icon={<ArrowRight size={16} color={colors.onPrimary} />}
          />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  split: {
    gap: spacing[4],
  },
  splitDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  rail: {
    gap: spacing[3],
  },
  railDesktop: {
    flex: 0.95,
  },
  railItem: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[1],
  },
  railTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  railNum: {
    fontSize: 11,
    letterSpacing: 1,
    fontVariant: ['tabular-nums'],
  },
  railTitle: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
  },
  railDesc: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  surfaceStage: {
    flex: 1.15,
    gap: spacing[4],
  },
  stageTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  competingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  competingSlab: {
    flex: 1,
    minWidth: 140,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: 4,
  },
  slabCode: {
    fontSize: 11,
    letterSpacing: 1,
  },
  slabDesc: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  fulcrumBox: {
    alignItems: 'center',
    paddingVertical: spacing[3],
    gap: 6,
  },
  beam: {
    width: '80%',
    height: 3,
    borderRadius: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  beamCap: {
    width: 12,
    height: 12,
    borderRadius: 2,
    marginTop: -9,
  },
  pivot: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  flipLabel: {
    fontSize: typography.sizes.xs,
    textAlign: 'center',
    marginTop: spacing[2],
  },
});
