import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';

const BEATS = [
  {
    num: '01',
    tool: 'Decision Studio',
    headline: 'Compare the move side by side.',
    body: 'Weigh higher salary, relocation costs, commute time, and flexibility across both cities with explicit priority weights.',
  },
  {
    num: '02',
    tool: 'Decision Twin',
    headline: 'Project 5 years of cash flow.',
    body: 'Add moving expenses, rent growth, and income steps onto your baseline to see when savings recover.',
  },
  {
    num: '03',
    tool: 'LifeMap',
    headline: 'Combine it with other plans.',
    body: 'Layer a vehicle purchase or course onto the same timeline to detect monthly cash-flow collisions.',
  },
  {
    num: '04',
    tool: 'Opportunity Radar',
    headline: 'Watch assumptions after you move.',
    body: 'Update actual rent or commute costs later and see immediately whether the original decision still holds.',
  },
];

export function ConnectedStorySection() {
  const [beat, setBeat] = useState(0);

  return (
    <View style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>CONNECTED DECISIONS</Text>
        <Text style={styles.headline}>
          One move to another city, seen across four beats.
        </Text>

        <View style={styles.storyGrid}>
          <View style={styles.beatsCol}>
            {BEATS.map((b, idx) => {
              const active = idx === beat;
              return (
                <Pressable
                  key={b.num}
                  onPress={() => setBeat(idx)}
                  style={[styles.beatRow, active && styles.beatRowActive]}
                >
                  <Text style={[styles.beatNum, active && { color: '#E47411' }]}>
                    {b.num} · {b.tool.toUpperCase()}
                  </Text>
                  <Text style={[styles.beatTitle, !active && { color: '#8A918C' }]}>
                    {b.headline}
                  </Text>
                  {active ? <Text style={styles.beatBody}>{b.body}</Text> : null}
                </Pressable>
              );
            })}
          </View>

          <View style={styles.stageCard}>
            <Text style={styles.stageTag}>
              BEAT {BEATS[beat].num} · {BEATS[beat].tool.toUpperCase()}
            </Text>
            <Svg width="100%" height={180} viewBox="0 0 360 180">
              <Line x1="20" y1="150" x2="340" y2="150" stroke="#222724" strokeWidth="1" />
              <Path
                d={
                  beat === 0
                    ? 'M 20 120 L 340 60'
                    : beat === 1
                      ? 'M 20 130 Q 140 120 340 42'
                      : beat === 2
                        ? 'M 20 110 Q 160 148 340 50'
                        : 'M 20 96 Q 180 72 340 84'
                }
                fill="none"
                stroke="#E47411"
                strokeWidth="3"
              />
              <Path
                d={
                  beat === 0
                    ? 'M 20 82 L 340 118'
                    : beat === 1
                      ? 'M 20 98 Q 160 90 340 108'
                      : beat === 2
                        ? 'M 20 86 Q 160 80 340 96'
                        : 'M 20 122 Q 180 110 340 52'
                }
                fill="none"
                stroke="#2E8B67"
                strokeWidth="2.4"
              />
              <Circle cx={100 + beat * 55} cy={95 - beat * 8} r="6.5" fill="#F9F7DB" />
            </Svg>
            <Text style={styles.stageCaption}>{BEATS[beat].body}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#0A0B0A',
    paddingHorizontal: 24,
    paddingVertical: 88,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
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
    color: '#F9F7DB',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
    maxWidth: 680,
  },
  storyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 40,
    alignItems: 'center',
  },
  beatsCol: {
    flex: 1,
    minWidth: 280,
  },
  beatRow: {
    paddingVertical: 18,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
    gap: 6,
  },
  beatRowActive: {
    borderTopColor: '#E47411',
  },
  beatNum: {
    color: '#6E7572',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
  },
  beatTitle: {
    color: '#F9F7DB',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  beatBody: {
    color: '#B2BAB5',
    fontSize: 14,
    lineHeight: 21,
  },
  stageCard: {
    flex: 1.1,
    minWidth: 280,
    backgroundColor: '#020202',
    borderWidth: 1,
    borderColor: '#232724',
    borderRadius: 12,
    padding: 24,
    gap: 16,
  },
  stageTag: {
    color: '#E47411',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
  },
  stageCaption: {
    color: '#D8D1A8',
    fontSize: 14,
    lineHeight: 21,
  },
});
