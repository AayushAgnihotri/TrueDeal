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

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLabel,
  padded = true,
}: CardProps) {
  const { colors, isDark } = useTheme();

  const cardStyle: ViewStyle[] = [
    styles.card,
    {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
    },
    !isDark && Platform.OS !== 'android' ? styles.lightShadow : undefined,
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
  lightShadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  androidElevation: {
    elevation: 2,
  },
  pressed: {
    opacity: 0.9,
  },
});
