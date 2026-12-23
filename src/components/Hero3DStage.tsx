import React, { useMemo, useState } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ArrowUpRight } from 'lucide-react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface Hero3DStageProps {
  onSelectTrueCost: () => void;
  onSelectBetterDeal: () => void;
}

export function Hero3DStage({
  onSelectTrueCost,
  onSelectBetterDeal,
}: Hero3DStageProps) {
  const { colors, isDark, reduceMotion } = useTheme();
  const [tilt] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));

  const springBack = useMemo(
    () => () => {
      Animated.spring(tilt, {
        toValue: { x: 0, y: 0 },
        tension: 120,
        friction: 14,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    },
    [tilt],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => Platform.OS !== 'web',
        onMoveShouldSetPanResponder: (_, gesture) =>
          Platform.OS !== 'web' &&
          (Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4),
        onPanResponderMove: (_, gesture) => {
          if (reduceMotion) return;
          const maxTilt = 12;
          const rx = Math.max(-maxTilt, Math.min(maxTilt, -gesture.dy / 10));
          const ry = Math.max(-maxTilt, Math.min(maxTilt, gesture.dx / 10));
          tilt.setValue({ x: ry, y: rx });
        },
        onPanResponderRelease: springBack,
        onPanResponderTerminate: springBack,
      }),
    [reduceMotion, tilt, springBack],
  );

  const animatedStageStyle = reduceMotion
    ? undefined
    : {
        transform: [
          { perspective: 950 },
          {
            rotateX: tilt.y.interpolate({
              inputRange: [-15, 15],
              outputRange: ['-15deg', '15deg'],
            }),
          },
          {
            rotateY: tilt.x.interpolate({
              inputRange: [-15, 15],
              outputRange: ['-15deg', '15deg'],
            }),
          },
        ],
      };

  const handleWebPointerMove = (e: {
    nativeEvent: { locationX?: number; locationY?: number };
    currentTarget?: unknown;
  }) => {
    if (Platform.OS !== 'web' || reduceMotion) return;
    const target = e.currentTarget as HTMLElement | undefined;
    const rect = target?.getBoundingClientRect?.();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const clientX =
      (e.nativeEvent as unknown as { clientX?: number }).clientX ??
      rect.left + (e.nativeEvent.locationX ?? rect.width / 2);
    const clientY =
      (e.nativeEvent as unknown as { clientY?: number }).clientY ??
      rect.top + (e.nativeEvent.locationY ?? rect.height / 2);

    const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;

    Animated.spring(tilt, {
      toValue: { x: nx * 10, y: -ny * 10 },
      tension: 140,
      friction: 16,
      useNativeDriver: false,
    }).start();
  };

  const handleWebPointerLeave = () => {
    if (Platform.OS !== 'web' || reduceMotion) return;
    springBack();
  };

  const webPointerProps =
    Platform.OS === 'web'
      ? {
          onMouseMove: handleWebPointerMove,
          onMouseLeave: handleWebPointerLeave,
        }
      : {};

  return (
    <View
      {...panResponder.panHandlers}
      {...(webPointerProps as Record<string, unknown>)}
      style={[
        styles.stage,
        {
          backgroundColor: colors.surfaceAlt,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Subtle architectural grid lines */}
      <View
        pointerEvents="none"
        style={[
          styles.crosshairH,
          { backgroundColor: colors.border },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.crosshairV,
          { backgroundColor: colors.border },
        ]}
      />

      <Animated.View style={[styles.objectsLayer, animatedStageStyle]}>
        {/* Physical Object A: TrueCost Layered Monolith */}
        <View style={styles.objectWrapLeft}>
          <View
            pointerEvents="none"
            style={[
              styles.contactShadow,
              {
                backgroundColor: isDark
                  ? 'rgba(0,0,0,0.55)'
                  : 'rgba(20,22,21,0.16)',
              },
            ]}
          />
          <Pressable
            onPress={onSelectTrueCost}
            accessibilityRole="button"
            accessibilityLabel="Explore TrueCost ownership calculator"
            style={({ pressed }) => [
              styles.monolith,
              {
                backgroundColor: colors.surfaceInstrument,
                borderColor: colors.metallicBorder,
                transform: pressed ? [{ translateY: 2 }] : undefined,
              },
            ]}
          >
            <View style={styles.monolithHeader}>
              <Text
                style={[
                  styles.objTag,
                  {
                    color: colors.accent,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              >
                01 · TRUECOST
              </Text>
              <ArrowUpRight size={15} color={colors.textMutedOnInstrument} />
            </View>

            <Text
              style={[
                styles.objFigure,
                {
                  color: colors.textOnInstrument,
                  fontFamily: typography.fonts.bold,
                },
              ]}
            >
              $1,583
              <Text style={styles.objUnit}>/mo</Text>
            </Text>

            {/* Stacked physical cost layers */}
            <View style={styles.layerStack}>
              <View
                style={[
                  styles.layerBar,
                  { backgroundColor: colors.primary, width: '100%' },
                ]}
              />
              <View
                style={[
                  styles.layerBar,
                  { backgroundColor: colors.metallic, width: '68%' },
                ]}
              />
              <View
                style={[
                  styles.layerBar,
                  { backgroundColor: colors.accent, width: '42%' },
                ]}
              />
            </View>

            <Text
              style={[
                styles.objCaption,
                {
                  color: colors.textMutedOnInstrument,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              Sticker + running − resale
            </Text>
          </Pressable>
        </View>

        {/* Physical Object B: BetterDeal Balance Slab */}
        <View style={styles.objectWrapRight}>
          <View
            pointerEvents="none"
            style={[
              styles.contactShadow,
              {
                backgroundColor: isDark
                  ? 'rgba(0,0,0,0.5)'
                  : 'rgba(20,22,21,0.14)',
              },
            ]}
          />
          <Pressable
            onPress={onSelectBetterDeal}
            accessibilityRole="button"
            accessibilityLabel="Explore BetterDeal side-by-side comparison"
            style={({ pressed }) => [
              styles.slab,
              {
                backgroundColor: colors.surface,
                borderColor: colors.metallicBorder,
                transform: pressed ? [{ translateY: 2 }] : undefined,
              },
            ]}
          >
            <View style={styles.monolithHeader}>
              <Text
                style={[
                  styles.objTag,
                  {
                    color: colors.primary,
                    fontFamily: typography.fonts.semibold,
                  },
                ]}
              >
                02 · BETTERDEAL
              </Text>
              <ArrowUpRight size={15} color={colors.textMuted} />
            </View>

            <View style={styles.balancePreview}>
              <View
                style={[
                  styles.beam,
                  {
                    backgroundColor: colors.text,
                    transform: [{ rotate: '-5deg' }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.beamWeightLeft,
                    { backgroundColor: colors.metallic },
                  ]}
                />
                <View
                  style={[
                    styles.beamWeightRight,
                    { backgroundColor: colors.accent },
                  ]}
                />
              </View>
              <View
                style={[
                  styles.fulcrum,
                  { borderBottomColor: colors.primary },
                ]}
              />
            </View>

            <Text
              style={[
                styles.slabMetric,
                {
                  color: colors.text,
                  fontFamily: typography.fonts.bold,
                },
              ]}
            >
              A vs B · Flip Point
            </Text>
            <Text
              style={[
                styles.objCaption,
                {
                  color: colors.textMuted,
                  fontFamily: typography.fonts.regular,
                },
              ]}
            >
              Break-even & time threshold
            </Text>
          </Pressable>
        </View>
      </Animated.View>

      <Text
        style={[
          styles.stageHint,
          { color: colors.textMuted, fontFamily: typography.fonts.medium },
        ]}
      >
        {Platform.OS === 'web'
          ? 'Move cursor to tilt · Click an instrument to begin'
          : 'Drag to tilt · Tap an instrument to begin'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[6],
    minHeight: 340,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  crosshairH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    opacity: 0.55,
  },
  crosshairV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    width: 1,
    opacity: 0.55,
  },
  objectsLayer: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[4],
    paddingVertical: spacing[3],
  },
  objectWrapLeft: {
    position: 'relative',
    minWidth: 210,
    flex: 1,
    maxWidth: 260,
  },
  objectWrapRight: {
    position: 'relative',
    minWidth: 210,
    flex: 1,
    maxWidth: 260,
    marginTop: spacing[4],
  },
  contactShadow: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: -10,
    height: 18,
    borderRadius: 12,
  },
  monolith: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[3],
  },
  slab: {
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[2],
  },
  monolithHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  objTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  objFigure: {
    fontSize: typography.sizes['2xl'],
    lineHeight: typography.lineHeights['2xl'],
    fontVariant: ['tabular-nums'],
  },
  objUnit: {
    fontSize: typography.sizes.sm,
    opacity: 0.75,
  },
  layerStack: {
    gap: 5,
  },
  layerBar: {
    height: 6,
    borderRadius: 2,
  },
  objCaption: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  balancePreview: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
  beam: {
    width: '86%',
    height: 3,
    borderRadius: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  beamWeightLeft: {
    width: 14,
    height: 14,
    borderRadius: 2,
    marginTop: -12,
  },
  beamWeightRight: {
    width: 18,
    height: 18,
    borderRadius: 2,
    marginTop: -16,
  },
  fulcrum: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 12,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  slabMetric: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  stageHint: {
    fontSize: 11,
    letterSpacing: 0.4,
    textAlign: 'center',
    marginTop: spacing[2],
  },
});
