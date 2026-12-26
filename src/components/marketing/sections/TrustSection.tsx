import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { dsLayout } from '@/src/design-system';

const RULES = [
  {
    num: '01',
    title: 'Guest local storage',
    body: 'Explore every calculator and workspace with data stored strictly on your device.',
  },
  {
    num: '02',
    title: 'Optional account',
    body: 'Create an account only when you want authentication and profile settings.',
  },
  {
    num: '03',
    title: 'Explicit migration',
    body: 'Signing in never uploads local guest records automatically — you preview, back up, and approve every transfer.',
  },
  {
    num: '04',
    title: 'Controlled cloud sync',
    body: 'Synchronization is user-controlled with conflict resolution. No bank connectivity, no scraping, and no hidden background polling.',
  },
];

export function TrustSection() {
  return (
    <View nativeID="trust" style={styles.band}>
      <View style={styles.inner}>
        <View style={styles.leftCol}>
          <Text style={styles.eyebrow}>TRUST & PRIVACY</Text>
          <Text style={styles.statement}>
            Built so your financial thinking stays yours.
          </Text>
        </View>

        <View style={styles.rulesCol}>
          {RULES.map((rule) => (
            <View key={rule.num} style={styles.ruleRow}>
              <Text style={styles.ruleNum}>{rule.num}</Text>
              <View style={styles.ruleCopy}>
                <Text style={styles.ruleTitle}>{rule.title}</Text>
                <Text style={styles.ruleBody}>{rule.body}</Text>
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
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 92,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 56,
    alignItems: 'flex-start',
  },
  leftCol: {
    flex: 1,
    minWidth: 280,
    gap: 16,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  statement: {
    color: '#F9F7DB',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
  },
  rulesCol: {
    flex: 1.25,
    minWidth: 280,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#232724',
  },
  ruleNum: {
    color: '#E47411',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
    paddingTop: 3,
  },
  ruleCopy: {
    flex: 1,
    gap: 4,
  },
  ruleTitle: {
    color: '#F9F7DB',
    fontSize: 19,
    fontWeight: '700',
  },
  ruleBody: {
    color: '#B2BAB5',
    fontSize: 14.5,
    lineHeight: 22,
  },
});
