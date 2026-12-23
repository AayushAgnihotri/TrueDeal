import React from 'react';
import {
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export type CardVariant = 'default' | 'recessed' | 'instrument';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  variant?: CardVariant;
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  padded = true,
  variant = 'default',
}: CardProps) {
  const { colors, isDark } = useTheme();

  const surfaceBg =
    variant === 'instrument'
      ? colors.surfaceInstrument
      : variant === 'recessed'
        ? colors.surfaceAlt
        : colors.surface;

  const surfaceBorder =
    variant === 'instrument' ? colors.metallicBorder : colors.border;

  const cardStyle: ViewStyle[] = [
    styles.card,
    {
      backgroundColor: surfaceBg,
      borderColor: surfaceBorder,
      borderWidth: 1,
    },
    !isDark && variant === 'default' && Platform.OS !== 'android'
      ? styles.contactShadow
      : undefined,
    !isDark && variant === 'instrument' && Platform.OS !== 'android'
      ? styles.instrumentShadow
      : undefined,
    !isDark && Platform.OS === 'android' ? styles.androidElevation : undefined,
    padded ? styles.padded : undefined,
  ].filter(Boolean) as ViewStyle[];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          cardStyle,
          pressed ? styles.pressed : undefined,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
  },
  padded: {
    padding: spacing[4],
  },
  contactShadow: {
    shadowColor: '#141615',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  instrumentShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  androidElevation: {
    elevation: 2,
  },
  pressed: {
    opacity: 0.94,
    transform: [{ translateY: 1 }],
  },
});
