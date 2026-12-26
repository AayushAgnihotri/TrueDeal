import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';

const STAGES = [
  { id: 'CREATE', desc: 'Capture your decision, alternatives, and assumptions.' },
  { id: 'EVALUATE', desc: 'Calculate deterministic costs, trade-offs, and flip points.' },
  { id: 'SIMULATE', desc: 'Project multi-year cash flow and life events forward.' },
  { id: 'CONNECT', desc: 'Combine active decisions in LifeMap to catch collisions.' },
  { id: 'MONITOR', desc: 'Track renewals, price shifts, and assumption drift.' },
  { id: 'REASSESS', desc: 'Revisit the decision whenever reality changes.' },
];

export function LifecycleSection() {
  const [active, setActive] = useState(0);

  return (
    <View style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>HOW IT WORKS</Text>
        <Text style={styles.headline}>One continuous decision lifecycle.</Text>

        <View style={styles.layoutRow}>
          <View style={styles.loopWrap}>
            <Svg width={210} height={210} viewBox="0 0 210 210">
              <Circle
                cx="105"
                cy="105"
                r="82"
                fill="none"
                stroke="#D8D1A8"
                strokeWidth="2"
              />
              <Path
                d="M 105 23 A 82 82 0 1 1 23 105"
                fill="none"
                stroke="#E47411"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              {STAGES.map((s, idx) => {
                const angle = ((idx * 60 - 90) * Math.PI) / 180;
                const cx = 105 + 82 * Math.cos(angle);
                const cy = 105 + 82 * Math.sin(angle);
                const isSelected = idx === active;
                return (
                  <Circle
                    key={s.id}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 9 : 5.5}
                    fill={isSelected ? '#E47411' : '#020202'}
                  />
                );
              })}
            </Svg>
            <View style={styles.centerLabel}>
              <Text style={styles.centerStep}>0{active + 1}</Text>
              <Text style={styles.centerName}>{STAGES[active].id}</Text>
            </View>
          </View>

          <View style={styles.stageList}>
            {STAGES.map((s, idx) => {
              const isSelected = idx === active;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => setActive(idx)}
                  style={[
                    styles.stageRow,
                    isSelected ? styles.stageRowActive : undefined,
                  ]}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.stageNum,
                      { color: isSelected ? '#E47411' : '#8C8768' },
                    ]}
                  >
                    0{idx + 1}
                  </Text>
                  <View style={styles.stageCopy}>
                    <Text style={styles.stageName}>{s.id}</Text>
                    <Text style={styles.stageDesc}>{s.desc}</Text>
                  </View>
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
  band: {
    backgroundColor: '#F9F7DB',
    paddingHorizontal: 24,
    paddingVertical: 88,
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 36,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  headline: {
    color: '#020202',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
  },
  layoutRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 48,
  },
  loopWrap: {
    width: 210,
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    position: 'absolute',
    alignItems: 'center',
  },
  centerStep: {
    color: '#E47411',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  centerName: {
    color: '#020202',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1,
  },
  stageList: {
    flex: 1,
    minWidth: 280,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#D8D1A8',
  },
  stageRowActive: {
    borderTopColor: '#E47411',
  },
  stageNum: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
    paddingTop: 2,
  },
  stageCopy: {
    flex: 1,
    gap: 2,
  },
  stageName: {
    color: '#020202',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  stageDesc: {
    color: '#4C544F',
    fontSize: 14,
    lineHeight: 20,
  },
});
