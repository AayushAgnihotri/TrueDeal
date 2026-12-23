import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Button,
  Card,
  Pill,
  Screen,
  SectionHeader,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const VALID_TEMPLATES = new Set(['product', 'subscription', 'job']);

export default function BetterDealTemplateScreen() {
  const { template } = useLocalSearchParams<{ template: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const templateKey = Array.isArray(template) ? template[0] : template;

  if (!templateKey || !VALID_TEMPLATES.has(templateKey)) {
    return (
      <Screen>
        <SectionHeader title={en.notFound.title} subtitle={en.notFound.body} />
        <Button label={en.notFound.goHome} onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <View style={styles.footerRow}>
          <Text
            style={[
              styles.footerText,
              { color: colors.textMuted, fontFamily: typography.fonts.medium },
            ]}
          >
            {en.common.comingSoon}
          </Text>
          <Button
            label={en.form.viewResult}
            onPress={() => router.push('/result/draft')}
          />
        </View>
      }
    >
      <Pill label={`BetterDeal · ${templateKey}`} tone="primary" />
      <View style={styles.spacer} />
      <SectionHeader
        title={`BetterDeal: ${templateKey}`}
        subtitle={en.form.placeholderNotice}
      />
      <Card>
        <Text
          style={{
            color: colors.textMuted,
            fontFamily: typography.fonts.regular,
            fontSize: typography.sizes.sm,
          }}
        >
          {en.form.placeholderNotice}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  spacer: {
    height: spacing[3],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  footerText: {
    fontSize: typography.sizes.sm,
  },
});
