import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

interface TrueDealLogoProps {
  compact?: boolean;
  tone?: 'dark' | 'light';
}

/**
 * TrueDeal logo mark: two diverging decision lines meeting at a point in Signal Orange.
 */
export function TrueDealLogo({ compact = false, tone = 'dark' }: TrueDealLogoProps) {
  const wordColor = tone === 'dark' ? '#F9F7DB' : '#020202';
  const subColor = tone === 'dark' ? '#B2BAB5' : '#4C544F';

  return (
    <View style={styles.wrap}>
      <Svg width={28} height={28} viewBox="0 0 28 28">
        <Path
          d="M 4 22 L 12 14 L 24 6"
          fill="none"
          stroke="#E47411"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M 4 22 L 12 14 L 24 20"
          fill="none"
          stroke="#E47411"
          strokeWidth="2"
          strokeOpacity="0.58"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="12" cy="14" r="2.6" fill="#E47411" />
      </Svg>
      <View style={styles.textCol}>
        <Text style={[styles.wordmark, { color: wordColor }]}>TrueDeal</Text>
        {!compact ? (
          <Text style={[styles.tagline, { color: subColor }]}>
            THE ART OF BETTER DECISIONS
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  textCol: {
    justifyContent: 'center',
  },
  wordmark: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 20,
  },
  tagline: {
    fontSize: 8.5,
    fontWeight: '600',
    letterSpacing: 1.5,
    lineHeight: 11,
  },
});
