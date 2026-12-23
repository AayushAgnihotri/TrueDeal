import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Button } from './Button';
import { Card } from './Card';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon,
  title,
  body,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <Card style={styles.card}>
      <View style={[styles.iconWrap, { backgroundColor: colors.surfaceAlt }]}>
        {icon}
      </View>
      <Text
        style={[
          styles.title,
          { color: colors.text, fontFamily: typography.fonts.semibold },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.body,
          { color: colors.textMuted, fontFamily: typography.fonts.regular },
        ]}
      >
        {body}
      </Text>
      {actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          variant="secondary"
          style={styles.button}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[6],
    gap: spacing[2],
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
    textAlign: 'center',
  },
  body: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
    textAlign: 'center',
    maxWidth: 360,
  },
  button: {
    marginTop: spacing[3],
  },
});
