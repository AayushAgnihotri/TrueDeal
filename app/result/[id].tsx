import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  Card,
  Screen,
  SectionHeader,
  WinnerBadge,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function ResultScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const isDraft = id === 'draft';

  return (
    <Screen>
      <View style={styles.headerRow}>
        <SectionHeader
          title={isDraft ? en.result.draftTitle : en.result.savedTitle}
          subtitle={isDraft ? 'Unsaved draft' : `ID: ${id}`}
        />
        <WinnerBadge label={en.common.winner} />
      </View>

      <Card style={styles.card}>
        <Text
          style={[
            styles.notice,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {en.result.placeholderNotice}
        </Text>
        <Text
          style={[
            styles.disclaimer,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          {en.app.disclaimer}
        </Text>
      </Card>

      <View style={styles.actions}>
        <Button
          label={en.result.edit}
          variant="secondary"
          onPress={() => router.back()}
        />
        <Button
          label={en.notFound.goHome}
          variant="ghost"
          onPress={() => router.replace('/')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  card: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  notice: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  disclaimer: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
});
