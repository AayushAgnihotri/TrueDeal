import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useReducedMotion } from '@/src/design-system';
import {
  calculateDemoInstrument,
  DEFAULT_DEMO_CONFIG,
} from '@/src/marketing/demoInstrument';

export const HORIZON_CHIPS = [12, 24, 36, 48, 60] as const;
export const UPKEEP_CHIPS = [1100, 1800, 2600] as const;

export interface TrueDecisionInstrumentProps {
  compact?: boolean;
}

/**
 * Native SVG fallback (and 2D fallback on WebGL-less environments) for the
 * signature TrueDeal 3D decision instrument.
 */
export default function TrueDecisionInstrument({
  compact = false,
}: TrueDecisionInstrumentProps) {
  const reducedMotion = useReducedMotion();
  const [horizonMonths, setHorizonMonths] = useState<number>(
    DEFAULT_DEMO_CONFIG.horizonMonths,
  );
  const [monthlyUpkeepA, setMonthlyUpkeepA] = useState<number>(
    DEFAULT_DEMO_CONFIG.monthlyUpkeepA,
  );

  const model = useMemo(
    () =>
      calculateDemoInstrument({
        ...DEFAULT_DEMO_CONFIG,
        horizonMonths,
        monthlyUpkeepA,
      }),
    [horizonMonths, monthlyUpkeepA],
  );

  const toX = (m: number) => 22 + (m / 60) * 336;
  const toY = (cost: number) => 168 - (cost / model.maxCost) * 134;

  const first = model.series[0];
  const last = model.series[model.series.length - 1];
  const pathA = `M ${toX(first.month)} ${toY(first.costA)} L ${toX(last.month)} ${toY(last.costA)}`;
  const pathB = `M ${toX(first.month)} ${toY(first.costB)} L ${toX(last.month)} ${toY(last.costB)}`;

  const crossPt =
    model.crossoverMonth !== null ? model.series[model.crossoverMonth] : null;

  return (
    <View
      style={styles.shell}
      accessibilityLabel={`Live illustrative decision instrument comparing Option A and Option B over ${horizonMonths} months. ${model.leader} leads by ${model.margin.toLocaleString()}.`}
    >
      <View style={styles.headerRow}>
        <Text style={styles.eyebrow}>
          LIVE DECISION INSTRUMENT · ILLUSTRATIVE
        </Text>
        <Text style={styles.flipTag}>
          {model.crossoverMonth
            ? `Flip · Month ${model.crossoverMonth}`
            : 'No flip in 60m'}
        </Text>
      </View>

      <View style={styles.canvasCard}>
        <Svg
          width="100%"
          height={compact ? 165 : 210}
          viewBox="0 0 380 190"
        >
          <Rect x="0" y="0" width="380" height="190" rx="10" fill="#080A09" />
          {/* Background subtle grid */}
          {[50, 90, 130, 168].map((y) => (
            <Line
              key={y}
              x1="22"
              y1={y}
              x2="358"
              y2={y}
              stroke="#1C221F"
              strokeWidth="1"
            />
          ))}
          {/* Horizon dashed vertical plane */}
          <Line
            x1={toX(horizonMonths)}
            y1="20"
            x2={toX(horizonMonths)}
            y2="168"
            stroke="#E47411"
            strokeDasharray="4 4"
            strokeWidth="1.5"
          />
          {/* Option B (Warm Paper) */}
          <Path d={pathB} fill="none" stroke="#F9F7DB" strokeWidth="2.5" />
          {/* Option A (Forest Green) */}
          <Path d={pathA} fill="none" stroke="#2E8B67" strokeWidth="2.8" />
          {/* Flip point marker */}
          {crossPt ? (
            <>
              {!reducedMotion ? (
                <Circle
                  cx={toX(crossPt.month)}
                  cy={toY(crossPt.costA)}
                  r="11"
                  fill="#E47411"
                  fillOpacity="0.22"
                />
              ) : null}
              <Circle
                cx={toX(crossPt.month)}
                cy={toY(crossPt.costA)}
                r="5.5"
                fill="#E47411"
                stroke="#020202"
                strokeWidth="2"
              />
            </>
          ) : null}
        </Svg>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: '#2E8B67' }]} />
            <Text style={styles.legendText}>Option A · Lower start</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: '#F9F7DB' }]} />
            <Text style={styles.legendText}>Option B · Lower upkeep</Text>
          </View>
        </View>
      </View>

      <View style={styles.readoutRow}>
        <View style={styles.readoutCell}>
          <Text style={styles.readoutLabel}>OPTION A ({horizonMonths}M)</Text>
          <Text style={[styles.readoutValue, { color: '#2E8B67' }]}>
            {model.totalA.toLocaleString()}
          </Text>
        </View>
        <View style={styles.readoutCell}>
          <Text style={styles.readoutLabel}>OPTION B ({horizonMonths}M)</Text>
          <Text style={[styles.readoutValue, { color: '#F9F7DB' }]}>
            {model.totalB.toLocaleString()}
          </Text>
        </View>
        <View style={styles.readoutCell}>
          <Text style={[styles.readoutLabel, { color: '#E47411' }]}>
            {model.leader.toUpperCase()} LEADS
          </Text>
          <Text style={[styles.readoutValue, { color: '#E47411' }]}>
            +{model.margin.toLocaleString()}
          </Text>
        </View>
      </View>

      <View style={styles.controls}>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>HORIZON</Text>
          <View style={styles.chips}>
            {HORIZON_CHIPS.map((m) => {
              const active = horizonMonths === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setHorizonMonths(m)}
                  accessibilityRole="button"
                  style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#020202' : '#F9F7DB' },
                    ]}
                  >
                    {m}m
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>OPTION A UPKEEP / MO</Text>
          <View style={styles.chips}>
            {UPKEEP_CHIPS.map((u) => {
              const active = monthlyUpkeepA === u;
              return (
                <Pressable
                  key={u}
                  onPress={() => setMonthlyUpkeepA(u)}
                  accessibilityRole="button"
                  style={[styles.chip, active ? styles.chipActive : styles.chipIdle]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#020202' : '#F9F7DB' },
                    ]}
                  >
                    {u.toLocaleString()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    backgroundColor: '#0A0B0A',
    borderWidth: 1,
    borderColor: '#232724',
    borderRadius: 12,
    padding: 20,
    gap: 16,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
  },
  flipTag: {
    color: '#B2BAB5',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  canvasCard: {
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swatch: {
    width: 10,
    height: 3,
    borderRadius: 2,
  },
  legendText: {
    color: '#B2BAB5',
    fontSize: 11,
  },
  readoutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#1E221F',
  },
  readoutCell: {
    flex: 1,
    minWidth: 96,
    gap: 2,
  },
  readoutLabel: {
    color: '#B2BAB5',
    fontSize: 10,
    letterSpacing: 1,
    fontWeight: '600',
  },
  readoutValue: {
    fontSize: 20,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  controls: {
    gap: 10,
  },
  controlRow: {
    gap: 6,
  },
  controlLabel: {
    color: '#8D9590',
    fontSize: 10,
    letterSpacing: 1.2,
    fontFamily: 'monospace',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: '#E47411',
    borderColor: '#E47411',
  },
  chipIdle: {
    backgroundColor: '#121513',
    borderColor: '#2B302C',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
