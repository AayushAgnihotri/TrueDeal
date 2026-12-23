import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Lightbulb } from 'lucide-react-native';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Card } from './Card';

interface InsightCardProps {
  title: string;
  message: string;
}

export function InsightCard({ title, message }: InsightCardProps) {
  const { colors } = useTheme();

  return (
    <Card
      style={[
        styles.card,
        {
          borderColor: colors.primary,
          backgroundColor: colors.surface,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: colors.primarySoft },
        ]}
      >
        <Lightbulb size={18} color={colors.primary} />
      </View>
      <View style={styles.textCol}>
        <Text
          style={[
            styles.title,
            { color: colors.primary, fontFamily: typography.fonts.semibold },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            styles.message,
            { color: colors.text, fontFamily: typography.fonts.medium },
          ]}
        >
          {message}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  message: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
});
