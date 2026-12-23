import React, { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { WinnerBadge } from './Pill';

interface DecisionBalanceProps {
  labelA: string;
  valueA: string;
  subtextA?: string;
  labelB: string;
  valueB: string;
  subtextB?: string;
  winner: 'a' | 'b' | 'tie';
  thresholdText?: string;
}

export function DecisionBalance({
  labelA,
  valueA,
  subtextA,
  labelB,
  valueB,
  subtextB,
  winner,
  thresholdText,
}: DecisionBalanceProps) {
  const { colors, reduceMotion } = useTheme();
  const [tiltAnim] = useState(
    () => new Animated.Value(winner === 'a' ? -1 : winner === 'b' ? 1 : 0),
  );

  useEffect(() => {
    const target = winner === 'a' ? -1 : winner === 'b' ? 1 : 0;
    if (reduceMotion) {
      tiltAnim.setValue(target);
      return;
    }
    Animated.spring(tiltAnim, {
      toValue: target,
      tension: 110,
      friction: 12,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [winner, reduceMotion, tiltAnim]);

  const beamRotate = tiltAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-6deg', '0deg', '6deg'],
  });

  const winnerLabel =
    winner === 'a' ? `${labelA} Wins` : winner === 'b' ? `${labelB} Wins` : 'Tie';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceInstrument,
          borderColor: colors.metallicBorder,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text
          style={[
            styles.tag,
            { color: colors.accent, fontFamily: typography.fonts.semibold },
          ]}
        >
          DECISION BALANCE
        </Text>
        <WinnerBadge label={winnerLabel} />
      </View>

      {/* Competing Pans */}
      <View style={styles.pansRow}>
        <View
          style={[
            styles.pan,
            {
              backgroundColor: winner === 'a' ? '#232724' : '#1A1D1B',
              borderColor: winner === 'a' ? colors.accent : '#2E3330',
            },
          ]}
        >
          <Text
            style={[
              styles.panLabel,
              {
                color:
                  winner === 'a'
                    ? colors.accent
                    : colors.textMutedOnInstrument,
                fontFamily: typography.fonts.semibold,
              },
            ]}
          >
            {labelA}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.panValue,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {valueA}
          </Text>
          {subtextA ? (
            <Text
              style={[
                styles.panSub,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              {subtextA}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.pan,
            {
              backgroundColor: winner === 'b' ? '#232724' : '#1A1D1B',
              borderColor: winner === 'b' ? colors.accent : '#2E3330',
            },
          ]}
        >
          <Text
            style={[
              styles.panLabel,
              {
                color:
                  winner === 'b'
                    ? colors.accent
                    : colors.textMutedOnInstrument,
                fontFamily: typography.fonts.semibold,
              },
            ]}
          >
            {labelB}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.panValue,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {valueB}
          </Text>
          {subtextB ? (
            <Text
              style={[
                styles.panSub,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              {subtextB}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Physical Fulcrum Beam */}
      <View style={styles.beamStage}>
        <Animated.View
          style={[
            styles.beam,
            {
              backgroundColor: colors.textOnInstrument,
              transform: [{ rotate: beamRotate }],
            },
          ]}
        >
          <View
            style={[
              styles.beamEnd,
              {
                backgroundColor:
                  winner === 'a' ? colors.accent : colors.metallic,
              },
            ]}
          />
          <View
            style={[
              styles.beamEnd,
              {
                backgroundColor:
                  winner === 'b' ? colors.accent : colors.metallic,
              },
            ]}
          />
        </Animated.View>
        <View
          style={[
            styles.fulcrum,
            { borderBottomColor: colors.primary },
          ]}
        />
      </View>

      {thresholdText ? (
        <View
          style={[
            styles.thresholdBar,
            { backgroundColor: '#111312', borderColor: '#2E3330' },
          ]}
        >
          <Text
            style={[
              styles.thresholdText,
              {
                color: colors.textMutedOnInstrument,
                fontFamily: typography.fonts.medium,
              },
            ]}
          >
            {thresholdText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[4],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  pansRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  pan: {
    flex: 1,
    minWidth: 150,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    gap: 2,
  },
  panLabel: {
    fontSize: 11,
    letterSpacing: 0.6,
  },
  panValue: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
    fontVariant: ['tabular-nums'],
  },
  panSub: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  beamStage: {
    alignItems: 'center',
    paddingTop: spacing[4],
    paddingBottom: spacing[2],
    gap: 4,
  },
  beam: {
    width: '82%',
    height: 4,
    borderRadius: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  beamEnd: {
    width: 14,
    height: 14,
    borderRadius: 2,
    marginTop: -10,
  },
  fulcrum: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  thresholdBar: {
    borderRadius: radius.sharp,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  thresholdText: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
    textAlign: 'center',
  },
});
