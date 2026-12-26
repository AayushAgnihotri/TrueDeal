import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useReducedMotion } from '@/src/design-system';
import {
  calculateDemoInstrument,
  DEFAULT_DEMO_CONFIG,
} from '@/src/marketing/demoInstrument';
import {
  HORIZON_CHIPS,
  TrueDecisionInstrumentProps,
  UPKEEP_CHIPS,
} from './TrueDecisionInstrument';

/**
 * Web 3D layered glass-plate Decision Instrument.
 * Uses GPU-composited CSS 3D transforms + crisp SVG rather than heavyweight WebGL
 * to stay under ~4 KB bundle impact and maintain 60 fps on React 19.3 / Expo SDK 58.
 */
export default function TrueDecisionInstrumentWeb({
  compact = false,
}: TrueDecisionInstrumentProps) {
  const reducedMotion = useReducedMotion();
  const [horizonMonths, setHorizonMonths] = useState<number>(
    DEFAULT_DEMO_CONFIG.horizonMonths,
  );
  const [monthlyUpkeepA, setMonthlyUpkeepA] = useState<number>(
    DEFAULT_DEMO_CONFIG.monthlyUpkeepA,
  );
  const [tilt, setTilt] = useState({ rx: 7, ry: -9 });
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const draggingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });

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
  const toY = (cost: number) => 170 - (cost / model.maxCost) * 136;

  const first = model.series[0];
  const last = model.series[model.series.length - 1];
  const pathA = `M ${toX(first.month)} ${toY(first.costA)} L ${toX(last.month)} ${toY(last.costA)}`;
  const pathB = `M ${toX(first.month)} ${toY(first.costB)} L ${toX(last.month)} ${toY(last.costB)}`;
  const crossPt =
    model.crossoverMonth !== null ? model.series[model.crossoverMonth] : null;
  const activePoint =
    hoverMonth !== null ? model.series[hoverMonth] : model.series[horizonMonths];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    draggingRef.current = true;
    setIsDragging(true);
    lastPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1)));
    setHoverMonth(Math.round(relX * 60));

    if (!draggingRef.current || reducedMotion) return;
    const dx = e.clientX - lastPosRef.current.x;
    const dy = e.clientY - lastPosRef.current.y;
    lastPosRef.current = { x: e.clientX, y: e.clientY };
    setTilt((prev) => ({
      rx: Math.max(-14, Math.min(18, prev.rx - dy * 0.14)),
      ry: Math.max(-20, Math.min(20, prev.ry + dx * 0.16)),
    }));
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
    setIsDragging(false);
  };

  const stageTransform = reducedMotion
    ? 'none'
    : `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;

  return (
    <View
      style={styles.shell}
      accessibilityLabel={`Live illustrative decision instrument. ${model.leader} leads by ${model.margin.toLocaleString()} at month ${horizonMonths}.`}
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

      {/* 3D Layered Glass-Plate Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          draggingRef.current = false;
          setIsDragging(false);
          setHoverMonth(null);
        }}
        style={{
          position: 'relative',
          paddingTop: 6,
          paddingBottom: 8,
          cursor: reducedMotion ? 'default' : 'grab',
          userSelect: 'none',
          touchAction: 'pan-y',
        }}
      >
        <div
          style={{
            position: 'relative',
            borderRadius: 12,
            border: '1px solid rgba(216,209,168,0.18)',
            background:
              'linear-gradient(155deg, rgba(16,20,18,0.96) 0%, rgba(5,6,5,0.98) 100%)',
            boxShadow:
              '0 24px 60px rgba(0,0,0,0.65), inset 0 1px 0 rgba(249,247,219,0.08)',
            transform: stageTransform,
            transformStyle: 'preserve-3d',
            transition: isDragging
              ? 'none'
              : 'transform 380ms cubic-bezier(0.22,1,0.36,1)',
            padding: 8,
          }}
        >
          {/* Floating background glass plate for 3D depth */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 10,
              borderRadius: 10,
              border: '1px solid rgba(46,139,103,0.18)',
              transform: 'translateZ(-18px)',
              pointerEvents: 'none',
            }}
          />

          <Svg
            width="100%"
            height={compact ? 168 : 220}
            viewBox="0 0 380 190"
          >
            <Defs>
              <LinearGradient id="tdFadeA" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#2E8B67" stopOpacity="0.22" />
                <Stop offset="100%" stopColor="#2E8B67" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="380" height="190" rx="8" fill="#060807" />
            {[46, 86, 128, 170].map((y) => (
              <Line
                key={y}
                x1="22"
                y1={y}
                x2="358"
                y2={y}
                stroke="#1A201D"
                strokeWidth="1"
              />
            ))}
            {/* Area hint under Option A */}
            <Path
              d={`${pathA} L ${toX(60)} 170 L ${toX(0)} 170 Z`}
              fill="url(#tdFadeA)"
            />
            {/* Sliding ownership-horizon dashed plane */}
            <Line
              x1={toX(horizonMonths)}
              y1="16"
              x2={toX(horizonMonths)}
              y2="170"
              stroke="#E47411"
              strokeDasharray="4 4"
              strokeWidth="1.6"
            />
            {/* Hover indicator */}
            {hoverMonth !== null ? (
              <Line
                x1={toX(hoverMonth)}
                y1="16"
                x2={toX(hoverMonth)}
                y2="170"
                stroke="#D8D1A8"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
            ) : null}
            {/* Option B (Warm Paper) */}
            <Path d={pathB} fill="none" stroke="#F9F7DB" strokeWidth="2.4" />
            {/* Option A (Forest Green) */}
            <Path d={pathA} fill="none" stroke="#2E8B67" strokeWidth="2.8" />
            {/* Glowing crossover marker */}
            {crossPt ? (
              <>
                <Circle
                  cx={toX(crossPt.month)}
                  cy={toY(crossPt.costA)}
                  r={reducedMotion ? 8 : 13}
                  fill="#E47411"
                  fillOpacity="0.22"
                />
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

          {/* Desktop hover tooltip */}
          {hoverMonth !== null && activePoint ? (
            <div
              style={{
                position: 'absolute',
                top: 12,
                right: 14,
                backgroundColor: 'rgba(2,2,2,0.9)',
                border: '1px solid #2B302C',
                borderRadius: 6,
                padding: '6px 10px',
                fontSize: 11,
                fontFamily: 'monospace',
                color: '#F9F7DB',
                pointerEvents: 'none',
              }}
            >
              Month {activePoint.month} · A: {activePoint.costA.toLocaleString()} · B:{' '}
              {activePoint.costB.toLocaleString()}
            </div>
          ) : null}
        </div>
      </div>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#2E8B67' }]} />
          <Text style={styles.legendText}>Option A · Lower start</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: '#F9F7DB' }]} />
          <Text style={styles.legendText}>Option B · Lower upkeep</Text>
        </View>
        <Text style={styles.dragHint}>Drag to tilt · Hover to inspect</Text>
      </View>

      {/* Accessible live readout */}
      <div aria-live="polite" style={{ display: 'contents' }}>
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
      </div>

      <View style={styles.controls}>
        <View style={styles.controlRow}>
          <Text style={styles.controlLabel}>OWNERSHIP HORIZON</Text>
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
    gap: 14,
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
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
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
  dragHint: {
    color: '#6E7572',
    fontSize: 10,
    fontFamily: 'monospace',
    marginLeft: 'auto',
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
