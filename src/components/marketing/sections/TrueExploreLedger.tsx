import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { dsLayout } from '@/src/design-system';
import { LEDGER_TOOLS } from './motionData';

export interface TrueExploreLedgerProps {
  onOpenRoute: (route: string) => void;
}

/**
 * Native fallback for Explore the Instruments: clean vertical list with no pinning
 * and no pointer effects.
 */
export function TrueExploreLedger({ onOpenRoute }: TrueExploreLedgerProps) {
  return (
    <View nativeID="instruments" style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>EXPLORE THE INSTRUMENTS · ILLUSTRATIVE</Text>
        <Text style={styles.headline}>
          Seven asymmetric tools. One honest picture.
        </Text>
        <View style={styles.list}>
          {LEDGER_TOOLS.map((item) => (
            <Pressable
              key={item.num}
              onPress={() => onOpenRoute(item.route)}
              accessibilityRole="link"
              style={styles.row}
            >
              <View style={styles.top}>
                <Text style={styles.num}>{item.num}</Text>
                <Text style={styles.link}>Open TrueDeal →</Text>
              </View>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.summary}>{item.summary}</Text>
              <Text style={styles.example}>{item.example}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 72,
    borderTopWidth: 1,
    borderTopColor: '#1A1E1B',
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
    color: '#F9F7DB',
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1,
    fontWeight: '800',
  },
  list: {
    gap: 0,
  },
  row: {
    borderTopWidth: 1,
    borderTopColor: '#232724',
    paddingVertical: 22,
    gap: 8,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  num: {
    color: '#E47411',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  link: {
    color: '#F9F7DB',
    fontSize: 12.5,
    fontWeight: '600',
  },
  name: {
    color: '#F9F7DB',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  summary: {
    color: '#B2BAB5',
    fontSize: 14.5,
    lineHeight: 21,
  },
  example: {
    color: '#7C847F',
    fontSize: 11,
    fontFamily: 'monospace',
  },
});
