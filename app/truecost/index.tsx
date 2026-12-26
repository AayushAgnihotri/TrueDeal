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
  Car,
  GraduationCap,
  Laptop,
  Layers,
  Receipt,
  Repeat,
  Zap,
} from 'lucide-react-native';
import { Button, Card, Pill, Screen, SectionHeader } from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface TrueCostModel {
  id:
    | 'device'
    | 'appliance'
    | 'subscription'
    | 'car'
    | 'bill-optimizer'
    | 'education-roi';
  num: string;
  title: string;
  description: string;
  icon: typeof Laptop;
  layers: {
    label: string;
    detail: string;
    weightPct: number;
    tone: 'primary' | 'metallic' | 'accent' | 'deduction';
  }[];
}

const TRUECOST_MODELS: TrueCostModel[] = [
  {
    id: 'device',
    num: '01',
    title: en.templates.device.title,
    description: en.templates.device.description,
    icon: Laptop,
    layers: [
      {
        label: 'Purchase + Accessories',
        detail: 'Upfront hardware, case, warranty',
        weightPct: 100,
        tone: 'primary',
      },
      {
        label: 'Repairs & Add-ons',
        detail: 'Battery, cloud storage, insurance',
        weightPct: 58,
        tone: 'metallic',
      },
      {
        label: 'Resale Credit',
        detail: 'Recovered at end of ownership',
        weightPct: 36,
        tone: 'deduction',
      },
    ],
  },
  {
    id: 'appliance',
    num: '02',
    title: en.templates.appliance.title,
    description: en.templates.appliance.description,
    icon: Zap,
    layers: [
      {
        label: 'Purchase + Installation',
        detail: 'Unit price & delivery setup',
        weightPct: 86,
        tone: 'primary',
      },
      {
        label: 'Electricity (kWh × Tariff)',
        detail: 'Daily wattage over ownership years',
        weightPct: 100,
        tone: 'accent',
      },
      {
        label: 'Maintenance − Resale',
        detail: 'Annual servicing minus salvage',
        weightPct: 44,
        tone: 'metallic',
      },
    ],
  },
  {
    id: 'subscription',
    num: '03',
    title: en.templates.subscription.title,
    description: en.templates.subscription.description,
    icon: Repeat,
    layers: [
      {
        label: 'Base Recurring Fee',
        detail: 'Monthly price across commitment',
        weightPct: 90,
        tone: 'primary',
      },
      {
        label: 'Annual Renewal Hikes',
        detail: 'Compounding yearly increases',
        weightPct: 52,
        tone: 'accent',
      },
      {
        label: 'Unused Months Waste',
        detail: 'Spend paid without active use',
        weightPct: 38,
        tone: 'metallic',
      },
    ],
  },
  {
    id: 'car',
    num: '04',
    title: en.templates.car.title,
    description: en.templates.car.description,
    icon: Car,
    layers: [
      {
        label: 'Vehicle Price − Resale',
        detail: 'Net depreciation over ownership',
        weightPct: 100,
        tone: 'primary',
      },
      {
        label: 'Fuel & Insurance',
        detail: 'Annual running and coverage costs',
        weightPct: 68,
        tone: 'accent',
      },
      {
        label: 'Maintenance & Taxes',
        detail: 'Servicing, tires, registration',
        weightPct: 40,
        tone: 'metallic',
      },
    ],
  },
  {
    id: 'bill-optimizer',
    num: '05',
    title: en.templates.billOptimizer.title,
    description: en.templates.billOptimizer.description,
    icon: Receipt,
    layers: [
      {
        label: 'Current Plan Trajectory',
        detail: 'Monthly bill + annual rate hikes',
        weightPct: 100,
        tone: 'primary',
      },
      {
        label: 'New Plan Savings',
        detail: 'Lower recurring monthly spend',
        weightPct: 62,
        tone: 'deduction',
      },
      {
        label: 'Exit & Setup Fees',
        detail: 'Early termination & switching cost',
        weightPct: 28,
        tone: 'accent',
      },
    ],
  },
  {
    id: 'education-roi',
    num: '06',
    title: en.templates.educationRoi.title,
    description: en.templates.educationRoi.description,
    icon: GraduationCap,
    layers: [
      {
        label: 'Tuition & Supplies',
        detail: 'Direct program and exam fees',
        weightPct: 84,
        tone: 'primary',
      },
      {
        label: 'Foregone Income',
        detail: 'Opportunity cost during study',
        weightPct: 54,
        tone: 'accent',
      },
      {
        label: 'Projected Salary Gain',
        detail: 'Cumulative boost over horizon',
        weightPct: 100,
        tone: 'deduction',
      },
    ],
  },
];

export default function TrueCostPickerScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<TrueCostModel['id']>('device');
  const [expandedLayer, setExpandedLayer] = useState<number>(0);

  const isDesktop = width >= layout.tabletBreakpoint;
  const active =
    TRUECOST_MODELS.find((m) => m.id === selectedId) ?? TRUECOST_MODELS[0];

  const layerColor = (tone: TrueCostModel['layers'][number]['tone']) => {
    if (tone === 'primary') return colors.primary;
    if (tone === 'accent') return colors.accent;
    if (tone === 'deduction') return colors.success;
    return colors.metallic;
  };

  return (
    <Screen>
      <View style={styles.headerWrap}>
        <Pill label="01 · OWNERSHIP ENGINE" tone="neutral" />
        <SectionHeader
          title={en.templates.truecostPickerTitle}
          subtitle="Select an object to inspect its physical cost layers before calculating."
        />
      </View>

      <View style={[styles.split, isDesktop && styles.splitDesktop]}>
        {/* Selector Rail */}
        <View style={[styles.rail, isDesktop && styles.railDesktop]}>
          {TRUECOST_MODELS.map((tpl) => {
            const Icon = tpl.icon;
            const selected = tpl.id === selectedId;
            return (
              <Pressable
                key={tpl.id}
                onPress={() => {
                  setSelectedId(tpl.id);
                  setExpandedLayer(0);
                }}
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

        {/* Interactive Layered Ownership Stack */}
        <Card variant="instrument" style={styles.stackStage}>
          <View style={styles.stageHeader}>
            <View style={styles.stageTitleRow}>
              <Layers size={18} color={colors.accent} />
              <Text
                style={[
                  styles.stageTag,
                  {
                    color: colors.accent,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              >
                PHYSICAL COST LAYERS · {active.title.toUpperCase()}
              </Text>
            </View>
            <Text
              style={[
                styles.stageHint,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              Tap a layer to inspect what drives the real monthly cost.
            </Text>
          </View>

          <View style={styles.platesContainer}>
            {active.layers.map((layer, idx) => {
              const isOpen = expandedLayer === idx;
              const barColor = layerColor(layer.tone);
              return (
                <Pressable
                  key={layer.label}
                  onPress={() => setExpandedLayer(idx)}
                  accessibilityRole="button"
                  accessibilityLabel={layer.label}
                  style={[
                    styles.plate,
                    {
                      backgroundColor: isOpen ? '#232724' : '#1D201E',
                      borderColor: isOpen ? barColor : '#2E3330',
                      borderLeftWidth: 4,
                      borderLeftColor: barColor,
                    },
                  ]}
                >
                  <View style={styles.plateTop}>
                    <Text
                      style={[
                        styles.plateLabel,
                        {
                          color: colors.textOnInstrument,
                          fontFamily: typography.fonts.semibold,
                        },
                      ]}
                    >
                      {layer.label}
                    </Text>
                    <Text
                      style={[
                        styles.plateIndex,
                        {
                          color: barColor,
                          fontFamily: typography.fonts.semibold,
                        },
                      ]}
                    >
                      L{idx + 1}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.plateTrack,
                      { backgroundColor: '#111312' },
                    ]}
                  >
                    <View
                      style={[
                        styles.plateFill,
                        {
                          width: `${layer.weightPct}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>

                  {isOpen ? (
                    <Text
                      style={[
                        styles.plateDetail,
                        {
                          color: colors.textMutedOnInstrument,
                          fontFamily: typography.fonts.regular,
                        },
                      ]}
                    >
                      {layer.detail}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <Button
            label={`Open ${active.title} Calculator`}
            fullWidth
            onPress={() => router.push(`/truecost/${active.id}`)}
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
  stackStage: {
    flex: 1.15,
    gap: spacing[4],
  },
  stageHeader: {
    gap: 4,
  },
  stageTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  stageTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  stageHint: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  platesContainer: {
    gap: spacing[3],
  },
  plate: {
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: spacing[2],
  },
  plateTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  plateLabel: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  plateIndex: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  plateTrack: {
    height: 6,
    borderRadius: 2,
    overflow: 'hidden',
  },
  plateFill: {
    height: 6,
    borderRadius: 2,
  },
  plateDetail: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
