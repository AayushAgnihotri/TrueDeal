import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';

interface FinalCtaSectionProps {
  onGetStarted: () => void;
  onExploreGuest: () => void;
}

export function FinalCtaSection({
  onGetStarted,
  onExploreGuest,
}: FinalCtaSectionProps) {
  return (
    <View style={styles.band}>
      {/* Faint oversized outline of the instrument in the background */}
      <View style={styles.bgArt} pointerEvents="none">
        <Svg width={520} height={260} viewBox="0 0 520 260">
          <Path
            d="M 10 220 Q 190 190 510 30"
            fill="none"
            stroke="#020202"
            strokeOpacity="0.1"
            strokeWidth="3"
          />
          <Path
            d="M 10 120 Q 220 140 510 210"
            fill="none"
            stroke="#020202"
            strokeOpacity="0.1"
            strokeWidth="3"
          />
          <Circle cx="240" cy="144" r="14" fill="none" stroke="#020202" strokeOpacity="0.12" strokeWidth="3" />
        </Svg>
      </View>

      <View style={styles.inner}>
        <Text style={styles.headline}>
          Your next decision deserves the full picture.
        </Text>
        <View style={styles.actions}>
          <Pressable
            onPress={onGetStarted}
            accessibilityRole="button"
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryText}>Get Started</Text>
            <ArrowRight size={16} color="#F9F7DB" />
          </Pressable>
          <Pressable
            onPress={onExploreGuest}
            accessibilityRole="button"
            style={styles.secondaryBtn}
          >
            <Text style={styles.secondaryText}>Explore as Guest</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#E47411',
    paddingHorizontal: 24,
    paddingVertical: 96,
    overflow: 'hidden',
    position: 'relative',
  },
  bgArt: {
    position: 'absolute',
    right: -40,
    bottom: -20,
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 28,
  },
  headline: {
    color: '#020202',
    fontSize: 48,
    lineHeight: 50,
    letterSpacing: -1.6,
    fontWeight: '800',
    maxWidth: 700,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 4,
  },
  primaryText: {
    color: '#F9F7DB',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    borderWidth: 1.5,
    borderColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 4,
  },
  secondaryText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
});
