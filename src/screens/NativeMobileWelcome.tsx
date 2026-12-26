import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowRight, Calculator } from 'lucide-react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { dsRadius, dsSpacing, dsTypography } from '@/src/design-system';
import { useAuthStore } from '@/src/store/authStore';

const SLIDES = [
  {
    eyebrow: '01 · TRUECOST',
    title: 'Think beyond the price tag.',
    body: 'See the lifetime cost of purchases, subscriptions, cars, and jobs — including hidden running costs and resale.',
  },
  {
    eyebrow: '02 · FLIP POINTS',
    title: 'Know when the winner flips.',
    body: 'Deterministic break-even models show the exact month or hourly value where Option B beats Option A.',
  },
  {
    eyebrow: '03 · LOCAL-FIRST',
    title: 'Private by default.',
    body: 'Continue as a guest on this device anytime, or sign in later to migrate and sync across devices.',
  },
];

export default function NativeMobileWelcome() {
  const router = useRouter();
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const [step, setStep] = useState(0);
  const current = SLIDES[step];

  const handleGuest = () => {
    continueAsGuest();
    router.replace('/app' as never);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topRow}>
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <Calculator size={16} color="#020202" />
          </View>
          <Text style={styles.wordmark}>TrueDeal</Text>
        </View>
        <Pressable onPress={handleGuest} accessibilityRole="button">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <View style={styles.visualCard}>
        <Svg width="100%" height={170} viewBox="0 0 320 170">
          <Line
            x1="16"
            y1="145"
            x2="304"
            y2="145"
            stroke="#262A27"
            strokeWidth="1"
          />
          <Line
            x1={110 + step * 35}
            y1="20"
            x2={110 + step * 35}
            y2="145"
            stroke="#D8D1A8"
            strokeOpacity="0.35"
            strokeDasharray="3 3"
          />
          <Path
            d="M 16 122 Q 120 96 304 34"
            fill="none"
            stroke="#F9F7DB"
            strokeWidth="2.5"
          />
          <Path
            d="M 16 58 Q 140 72 304 114"
            fill="none"
            stroke="#2E8B67"
            strokeWidth="2.5"
          />
          <Circle
            cx={110 + step * 35}
            cy={96 - step * 8}
            r="7"
            fill="#E47411"
          />
        </Svg>
        <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
          {current.eyebrow}
        </Text>
        <Text style={styles.title}>{current.title}</Text>
        <Text style={styles.body}>{current.body}</Text>

        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => (
            <Pressable
              key={s.eyebrow}
              onPress={() => setStep(idx)}
              style={[
                styles.dot,
                idx === step ? styles.dotActive : styles.dotIdle,
              ]}
              accessibilityLabel={`Slide ${idx + 1}`}
            />
          ))}
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={() => router.push('/auth?mode=signup' as never)}
          style={styles.primaryBtn}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>Create Account</Text>
          <ArrowRight size={16} color="#020202" />
        </Pressable>
        <Pressable
          onPress={() => router.push('/auth' as never)}
          style={styles.secondaryBtn}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Sign In</Text>
        </Pressable>
        <Pressable
          onPress={handleGuest}
          style={styles.guestBtn}
          accessibilityRole="button"
        >
          <Text style={styles.guestText}>Continue as Guest</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#020202',
    paddingHorizontal: dsSpacing[5],
    paddingVertical: dsSpacing[4],
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[2],
  },
  logoMark: {
    width: 32,
    height: 32,
    borderRadius: dsRadius.input,
    backgroundColor: '#E47411',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: '#F9F7DB',
    fontSize: 20,
    fontWeight: '800',
  },
  skip: {
    color: '#B2BAB5',
    fontSize: 14,
    fontWeight: '600',
  },
  visualCard: {
    backgroundColor: '#0D0E0D',
    borderWidth: 1,
    borderColor: '#262A27',
    borderRadius: dsRadius.panel,
    padding: dsSpacing[5],
    gap: dsSpacing[3],
  },
  title: {
    color: '#F9F7DB',
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.9,
    fontWeight: '800',
  },
  body: {
    color: '#B2BAB5',
    fontSize: 15,
    lineHeight: 22,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: dsSpacing[2],
    marginTop: dsSpacing[2],
  },
  dot: {
    height: 5,
    borderRadius: 999,
  },
  dotActive: {
    width: 28,
    backgroundColor: '#E47411',
  },
  dotIdle: {
    width: 10,
    backgroundColor: '#353C39',
  },
  actions: {
    gap: dsSpacing[3],
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: dsRadius.sharp,
    backgroundColor: '#E47411',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: dsSpacing[2],
  },
  primaryText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    minHeight: 50,
    borderRadius: dsRadius.sharp,
    borderWidth: 1,
    borderColor: '#D8D1A8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    color: '#F9F7DB',
    fontSize: 15,
    fontWeight: '600',
  },
  guestBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestText: {
    color: '#B2BAB5',
    fontSize: 14,
    fontWeight: '600',
  },
});
