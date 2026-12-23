import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Button,
  Card,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { spacing, typography } from '@/src/theme/tokens';
import { ThemeMode } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: en.settings.themeSystem, value: 'system' },
  { label: en.settings.themeLight, value: 'light' },
  { label: en.settings.themeDark, value: 'dark' },
];

export default function SettingsScreen() {
  const { mode, setMode, colors } = useTheme();
  const router = useRouter();

  return (
    <Screen>
      <SectionHeader title={en.settings.title} />

      <View style={styles.stack}>
        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.appearance}
          </Text>
          <Text
            style={[
              styles.label,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.settings.themeLabel}
          </Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={mode}
            onChange={setMode}
            accessibilityLabel={en.settings.themeLabel}
          />
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.privacyTitle}
          </Text>
          <Text
            style={[
              styles.body,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.settings.privacyBody}
          </Text>
        </Card>

        <Card style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            {en.settings.aboutTitle}
          </Text>
          <View style={styles.row}>
            <Text
              style={[
                styles.body,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              {en.settings.versionLabel}
            </Text>
            <Text
              style={[
                styles.body,
                { color: colors.text, fontFamily: typography.fonts.semibold },
              ]}
            >
              1.0.0
            </Text>
          </View>
          <Text
            style={[
              styles.disclaimer,
              { color: colors.textMuted, fontFamily: typography.fonts.regular },
            ]}
          >
            {en.app.disclaimer}
          </Text>
        </Card>

        {__DEV__ ? (
          <Button
            label={en.settings.devGalleryLink}
            variant="secondary"
            onPress={() => router.push('/dev/gallery')}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  card: {
    gap: spacing[2],
  },
  cardTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  label: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  body: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  disclaimer: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
    marginTop: spacing[1],
  },
});
