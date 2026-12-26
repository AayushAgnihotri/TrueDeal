import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { dsLayout } from '@/src/design-system';

export function MarketingFooter() {
  const router = useRouter();

  return (
    <View style={styles.band}>
      <View style={styles.inner}>
        <View style={styles.topRow}>
          <Text style={styles.disclaimer}>
            © {new Date().getFullYear()} TrueDeal — Estimates based on your
            inputs. Not financial, tax, or legal advice.
          </Text>

          <View style={styles.cols}>
            <View style={styles.col}>
              <Text style={styles.colTitle}>PRODUCT</Text>
              <Pressable onPress={() => router.push('/truecost' as never)}>
                <Text style={styles.colLink}>TrueCost</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/betterdeal' as never)}>
                <Text style={styles.colLink}>BetterDeal</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/studio' as never)}>
                <Text style={styles.colLink}>Decision Studio</Text>
              </Pressable>
            </View>

            <View style={styles.col}>
              <Text style={styles.colTitle}>ACCOUNT</Text>
              <Pressable onPress={() => router.push('/auth' as never)}>
                <Text style={styles.colLink}>Sign In</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/auth?mode=signup' as never)}>
                <Text style={styles.colLink}>Get Started</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/app' as never)}>
                <Text style={styles.colLink}>Open TrueDeal</Text>
              </Pressable>
            </View>

            <View style={styles.col}>
              <Text style={styles.colTitle}>LEGAL</Text>
              <Pressable onPress={() => router.push('/settings' as never)}>
                <Text style={styles.colLink}>Privacy & Data</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/settings' as never)}>
                <Text style={styles.colLink}>Terms of Use</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <Text style={styles.giantWordmark} numberOfLines={1} adjustsFontSizeToFit>
          TRUEDEAL
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingTop: 56,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
    overflow: 'hidden',
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 40,
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 32,
  },
  disclaimer: {
    color: '#7E8681',
    fontSize: 12.5,
    lineHeight: 19,
    maxWidth: 320,
  },
  cols: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 40,
  },
  col: {
    gap: 8,
    minWidth: 110,
  },
  colTitle: {
    color: '#E47411',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  colLink: {
    color: '#D8D1A8',
    fontSize: 13.5,
    fontWeight: '500',
  },
  giantWordmark: {
    color: 'rgba(249,247,219,0.06)',
    fontSize: 120,
    lineHeight: 124,
    letterSpacing: 8,
    fontWeight: '900',
    textAlign: 'center',
  },
});
