import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dsLayout } from '@/src/design-system';
import { LIFECYCLE_STAGES } from './motionData';

/**
 * Native static vertical sequence for One continuous decision lifecycle.
 */
export function TrueLifecycle() {
  return (
    <View style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>HOW IT WORKS</Text>
        <Text style={styles.headline}>One continuous decision lifecycle.</Text>
        <View style={styles.list}>
          {LIFECYCLE_STAGES.map((stage, idx) => (
            <View key={stage.id} style={styles.row}>
              <Text style={styles.num}>0{idx + 1}</Text>
              <View style={styles.copy}>
                <Text style={styles.name}>{stage.id}</Text>
                <Text style={styles.desc}>{stage.desc}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#F9F7DB',
    paddingHorizontal: 24,
    paddingVertical: 72,
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 28,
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
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1,
    fontWeight: '800',
  },
  list: {
    borderLeftWidth: 2,
    borderLeftColor: '#E47411',
    paddingLeft: 18,
    gap: 18,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  num: {
    color: '#E47411',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  copy: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  desc: {
    color: '#4C544F',
    fontSize: 14,
    lineHeight: 20,
  },
});
