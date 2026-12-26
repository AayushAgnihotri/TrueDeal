import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { dsRadius, dsSpacing } from '../tokens/layout';
import { dsTypography } from '../typography/scale';

interface InteractiveDecisionInstrumentProps {
  onOpenStudio?: () => void;
  onOpenBetterDeal?: () => void;
  compact?: boolean;
}

const HORIZONS = [12, 24, 36, 48, 60] as const;

export function InteractiveDecisionInstrument({
  onOpenStudio,
  onOpenBetterDeal,
  compact = false,
}: InteractiveDecisionInstrumentProps) {
  const [horizonMonths, setHorizonMonths] = useState<number>(36);
  const [monthlyUpkeepA, setMonthlyUpkeepA] = useState<number>(1800);

  // Deterministic Option A (Lower upfront 38,000, higher monthly upkeep)
  // vs Option B (Higher upfront 64,000, lower monthly upkeep 650)
  const upfrontA = 38000;
  const upfrontB = 64000;
  const monthlyUpkeepB = 650;

  const model = useMemo(() => {
    const totalA = upfrontA + monthlyUpkeepA * horizonMonths;
    const totalB = upfrontB + monthlyUpkeepB * horizonMonths;
    const diff = Math.abs(totalA - totalB);
    const winner = totalA <= totalB ? 'Option A' : 'Option B';

    const monthlyDelta = monthlyUpkeepA - monthlyUpkeepB;
    const crossoverMonth =
      monthlyDelta > 0
        ? Math.ceil((upfrontB - upfrontA) / monthlyDelta)
        : null;

    const maxCost = Math.max(
      upfrontA + monthlyUpkeepA * 60,
      upfrontB + monthlyUpkeepB * 60,
      1,
    );
    const toX = (m: number) => 20 + (m / 60) * 320;
    const toY = (cost: number) => 148 - (cost / maxCost) * 118;

    const pathA = `M ${toX(0)} ${toY(upfrontA)} L ${toX(60)} ${toY(upfrontA + monthlyUpkeepA * 60)}`;
    const pathB = `M ${toX(0)} ${toY(upfrontB)} L ${toX(60)} ${toY(upfrontB + monthlyUpkeepB * 60)}`;

    const crossClamped =
      crossoverMonth && crossoverMonth > 0 && crossoverMonth <= 60
        ? crossoverMonth
        : null;
    const crossX = crossClamped ? toX(crossClamped) : null;
    const crossY = crossClamped
      ? toY(upfrontA + monthlyUpkeepA * crossClamped)
      : null;

    return {
      totalA,
      totalB,
      diff,
      winner,
      crossoverMonth,
      pathA,
      pathB,
      selX: toX(horizonMonths),
      crossX,
      crossY,
    };
  }, [horizonMonths, monthlyUpkeepA]);

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
          LIVE DECISION INSTRUMENT · BREAK-EVEN MODEL
        </Text>
        <Text style={[dsTypography.caption, { color: '#B2BAB5' }]}>
          {model.crossoverMonth
            ? `Flip point: Month ${model.crossoverMonth}`
            : 'Option A stays cheaper'}
        </Text>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricCol}>
          <Text style={[dsTypography.eyebrow, { color: '#B2BAB5' }]}>
            OPTION A ({horizonMonths}M)
          </Text>
          <Text style={[dsTypography.metricMedium, { color: '#F9F7DB' }]}>
            {model.totalA.toLocaleString()}
          </Text>
        </View>
        <View style={styles.metricCol}>
          <Text style={[dsTypography.eyebrow, { color: '#B2BAB5' }]}>
            OPTION B ({horizonMonths}M)
          </Text>
          <Text style={[dsTypography.metricMedium, { color: '#2E8B67' }]}>
            {model.totalB.toLocaleString()}
          </Text>
        </View>
        <View style={styles.metricCol}>
          <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
            AHEAD BY
          </Text>
          <Text style={[dsTypography.metricMedium, { color: '#E47411' }]}>
            {model.winner} ({model.diff.toLocaleString()})
          </Text>
        </View>
      </View>

      <View style={styles.svgWrap}>
        <Svg
          width="100%"
          height={compact ? 140 : 175}
          viewBox="0 0 360 165"
        >
          <Rect x="0" y="0" width="360" height="165" fill="#080908" rx="8" />
          <Line
            x1="20"
            y1="148"
            x2="340"
            y2="148"
            stroke="#262A27"
            strokeWidth="1"
          />
          {/* Selected horizon vertical marker */}
          <Line
            x1={model.selX}
            y1="18"
            x2={model.selX}
            y2="148"
            stroke="#D8D1A8"
            strokeOpacity="0.4"
            strokeDasharray="3 3"
            strokeWidth="1.5"
          />
          <Path d={model.pathA} fill="none" stroke="#F9F7DB" strokeWidth="2.5" />
          <Path d={model.pathB} fill="none" stroke="#2E8B67" strokeWidth="2.5" />
          {model.crossX && model.crossY ? (
            <Circle
              cx={model.crossX}
              cy={model.crossY}
              r="6.5"
              fill="#E47411"
              stroke="#020202"
              strokeWidth="2"
            />
          ) : null}
        </Svg>
      </View>

      {/* Interactive Controls */}
      <View style={styles.controlsBlock}>
        <View style={styles.controlGroup}>
          <Text style={[dsTypography.eyebrow, { color: '#B2BAB5' }]}>
            OWNERSHIP HORIZON
          </Text>
          <View style={styles.pillRow}>
            {HORIZONS.map((m) => {
              const active = horizonMonths === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setHorizonMonths(m)}
                  accessibilityRole="button"
                  style={[
                    styles.controlPill,
                    active ? styles.controlPillActive : styles.controlPillIdle,
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#020202' : '#F9F7DB',
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {m}m
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.controlGroup}>
          <Text style={[dsTypography.eyebrow, { color: '#B2BAB5' }]}>
            OPTION A MONTHLY UPKEEP
          </Text>
          <View style={styles.pillRow}>
            {[1100, 1800, 2600].map((val) => {
              const active = monthlyUpkeepA === val;
              return (
                <Pressable
                  key={val}
                  onPress={() => setMonthlyUpkeepA(val)}
                  accessibilityRole="button"
                  style={[
                    styles.controlPill,
                    active ? styles.controlPillActive : styles.controlPillIdle,
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#020202' : '#F9F7DB',
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {val.toLocaleString()}/mo
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {onOpenStudio || onOpenBetterDeal ? (
        <View style={styles.footerRow}>
          {onOpenBetterDeal ? (
            <Pressable onPress={onOpenBetterDeal} accessibilityRole="link">
              <Text style={[dsTypography.caption, { color: '#E47411' }]}>
                Run in BetterDeal →
              </Text>
            </Pressable>
          ) : null}
          {onOpenStudio ? (
            <Pressable onPress={onOpenStudio} accessibilityRole="link">
              <Text style={[dsTypography.caption, { color: '#F9F7DB' }]}>
                Model in Decision Studio →
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#020202',
    borderRadius: dsRadius.panel,
    borderWidth: 1,
    borderColor: '#262A27',
    padding: dsSpacing[5],
    gap: dsSpacing[4],
  },
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: dsSpacing[2],
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: dsSpacing[4],
  },
  metricCol: {
    flex: 1,
    minWidth: 110,
    gap: 2,
  },
  svgWrap: {
    borderRadius: dsRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E221F',
  },
  controlsBlock: {
    gap: dsSpacing[3],
  },
  controlGroup: {
    gap: dsSpacing[2],
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: dsSpacing[2],
  },
  controlPill: {
    paddingHorizontal: dsSpacing[3],
    paddingVertical: 7,
    borderRadius: dsRadius.sharp,
    borderWidth: 1,
  },
  controlPillActive: {
    backgroundColor: '#E47411',
    borderColor: '#E47411',
  },
  controlPillIdle: {
    backgroundColor: '#121412',
    borderColor: '#2C312D',
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: dsSpacing[3],
    paddingTop: dsSpacing[2],
    borderTopWidth: 1,
    borderTopColor: '#1D201E',
  },
});
