import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dsLayout } from '@/src/design-system';
import { CITY_BEATS, CITY_CLOSING } from './motionData';

/**
 * Native fallback for One move to another city: four stacked static beats.
 */
export function TrueCityStory() {
  return (
    <View style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>CONNECTED DECISIONS · ILLUSTRATIVE</Text>
        <Text style={styles.headline}>
          One move to another city, seen across four beats.
        </Text>
        <View style={styles.list}>
          {CITY_BEATS.map((beat) => (
            <View key={beat.num} style={styles.beat}>
              <Text style={styles.num}>
                {beat.num} · {beat.heading.toUpperCase()}
              </Text>
              <Text style={styles.copy}>{beat.copy}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.closing}>{CITY_CLOSING}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#0A0B0A',
    paddingHorizontal: 24,
    paddingVertical: 72,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 24,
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
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1,
    fontWeight: '800',
  },
  list: {
    gap: 0,
  },
  beat: {
    borderTopWidth: 1,
    borderTopColor: '#232724',
    paddingVertical: 18,
    gap: 6,
  },
  num: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
  },
  copy: {
    color: '#F9F7DB',
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '600',
  },
  closing: {
    color: '#D8D1A8',
    fontSize: 15,
    lineHeight: 22,
  },
});
