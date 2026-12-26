import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';

const LAYERS = [
  { num: '01', title: 'Purchase price', desc: 'Day one is rarely the real total.' },
  { num: '02', title: 'Running costs', desc: 'Energy, fuel, insurance, and recurring fees compound.' },
  { num: '03', title: 'Time', desc: 'Commutes and maintenance carry real hourly value.' },
  { num: '04', title: 'Risk', desc: 'Repairs, lock-in, and volatility shift outcomes.' },
  { num: '05', title: 'Financing', desc: 'Interest turns low stickers into high totals.' },
  { num: '06', title: 'Opportunity cost', desc: 'Cash tied up upfront cannot work elsewhere.' },
  { num: '07', title: 'Future shifts', desc: 'Income, rent, and life events reshape the winner.' },
];

export function ProblemSection() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const [activeLayer, setActiveLayer] = useState(2);

  return (
    <View nativeID="problem" style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>THE PROBLEM</Text>
        <Text style={styles.headline}>That price is only the beginning.</Text>

        {/* Scroll-driven / interactive timeline: horizontal on desktop, vertical left-line on mobile */}
        {isDesktop ? (
          <View style={styles.horizontalTimeline}>
            <View style={styles.hLineBase} />
            <View
              style={[
                styles.hLineActive,
                {
                  width: `${Math.round(((activeLayer + 1) / LAYERS.length) * 100)}%` as `${number}%`,
                },
              ]}
            />
            <View style={styles.hNodesRow}>
              {LAYERS.map((layer, idx) => {
                const lit = idx <= activeLayer;
                return (
                  <Pressable
                    key={layer.num}
                    onPress={() => setActiveLayer(idx)}
                    style={styles.hNode}
                    accessibilityRole="button"
                  >
                    <View
                      style={[
                        styles.dot,
                        lit ? styles.dotLit : styles.dotIdle,
                      ]}
                    />
                    <Text
                      style={[
                        styles.layerNum,
                        { color: lit ? '#E47411' : '#9B9677' },
                      ]}
                    >
                      {layer.num}
                    </Text>
                    <Text
                      style={[
                        styles.layerTitle,
                        { color: lit ? '#020202' : '#6A6751' },
                      ]}
                    >
                      {layer.title}
                    </Text>
                    <Text style={styles.layerDesc}>{layer.desc}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.verticalTimeline}>
            <View style={styles.vLine} />
            {LAYERS.map((layer, idx) => {
              const lit = idx <= activeLayer;
              return (
                <Pressable
                  key={layer.num}
                  onPress={() => setActiveLayer(idx)}
                  style={styles.vNode}
                >
                  <View
                    style={[styles.vDot, lit ? styles.dotLit : styles.dotIdle]}
                  />
                  <View style={styles.vTextCol}>
                    <Text
                      style={[
                        styles.layerNum,
                        { color: lit ? '#E47411' : '#8C8768' },
                      ]}
                    >
                      {layer.num}
                    </Text>
                    <Text style={styles.layerTitle}>{layer.title}</Text>
                    <Text style={styles.layerDesc}>{layer.desc}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Editorial Visual: two options starting close and diverging */}
        <View style={styles.divergenceStrip}>
          <View style={styles.divergenceCopy}>
            <Text style={styles.eyebrowDark}>CUMULATIVE DIVERGENCE</Text>
            <Text style={styles.divergenceTitle}>
              Similar upfront prices drift far apart once all seven layers stack.
            </Text>
          </View>
          <View style={styles.svgBox}>
            <Svg width="100%" height={120} viewBox="0 0 420 120">
              <Line
                x1="12"
                y1="104"
                x2="408"
                y2="104"
                stroke="#D8D1A8"
                strokeWidth="1"
              />
              <Path
                d="M 12 88 Q 160 80 408 24"
                fill="none"
                stroke="#E47411"
                strokeWidth="2.8"
              />
              <Path
                d="M 12 90 Q 160 86 408 68"
                fill="none"
                stroke="#176B47"
                strokeWidth="2.4"
              />
              <Circle cx="12" cy="89" r="4" fill="#020202" />
              <Circle cx="408" cy="24" r="4.5" fill="#E47411" />
              <Circle cx="408" cy="68" r="4.5" fill="#176B47" />
            </Svg>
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
    gap: 40,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  eyebrowDark: {
    color: '#4C544F',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    fontFamily: 'monospace',
  },
  headline: {
    color: '#020202',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
    maxWidth: 680,
  },
  horizontalTimeline: {
    position: 'relative',
    paddingTop: 18,
  },
  hLineBase: {
    position: 'absolute',
    top: 24,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#D8D1A8',
  },
  hLineActive: {
    position: 'absolute',
    top: 24,
    left: 0,
    height: 2,
    backgroundColor: '#E47411',
  },
  hNodesRow: {
    flexDirection: 'row',
    gap: 14,
  },
  hNode: {
    flex: 1,
    gap: 8,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 999,
    borderWidth: 2,
  },
  dotLit: {
    backgroundColor: '#E47411',
    borderColor: '#020202',
  },
  dotIdle: {
    backgroundColor: '#F9F7DB',
    borderColor: '#B8B28E',
  },
  verticalTimeline: {
    position: 'relative',
    gap: 22,
    paddingLeft: 26,
  },
  vLine: {
    position: 'absolute',
    left: 6,
    top: 6,
    bottom: 6,
    width: 2,
    backgroundColor: '#D8D1A8',
  },
  vNode: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  vDot: {
    position: 'absolute',
    left: -26,
    top: 4,
    width: 14,
    height: 14,
    borderRadius: 999,
    borderWidth: 2,
  },
  vTextCol: {
    gap: 3,
  },
  layerNum: {
    fontSize: 22,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  layerTitle: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  layerDesc: {
    color: '#4C544F',
    fontSize: 13,
    lineHeight: 19,
  },
  divergenceStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 24,
    paddingTop: 28,
    borderTopWidth: 1,
    borderTopColor: '#D8D1A8',
  },
  divergenceCopy: {
    flex: 1,
    minWidth: 260,
    gap: 8,
  },
  divergenceTitle: {
    color: '#020202',
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  svgBox: {
    flex: 1.2,
    minWidth: 280,
  },
});
