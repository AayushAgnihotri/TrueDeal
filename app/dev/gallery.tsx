import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  NumberField,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
  SliderField,
  WinnerBadge,
} from '@/src/components';
import { en } from '@/src/i18n/en';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function DevGalleryScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [price, setPrice] = useState(65000);
  const [years, setYears] = useState(3);
  const [segment, setSegment] = useState<'a' | 'b'>('a');

  if (!__DEV__) {
    return (
      <Screen>
        <EmptyState
          icon={<Sparkles size={22} color={colors.textMuted} />}
          title={en.notFound.title}
          body={en.notFound.body}
          actionLabel={en.notFound.goHome}
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <SectionHeader
        title={en.nav.gallery}
        subtitle="Phase 1 base components & tokens"
      />

      <View style={styles.stack}>
        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Buttons
          </Text>
          <View style={styles.rowWrap}>
            <Button label="Primary" onPress={() => {}} variant="primary" />
            <Button label="Secondary" onPress={() => {}} variant="secondary" />
            <Button label="Ghost" onPress={() => {}} variant="ghost" />
            <Button label="Danger" onPress={() => {}} variant="danger" />
            <Button label="Disabled" onPress={() => {}} disabled />
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Pills & WinnerBadge
          </Text>
          <View style={styles.rowWrap}>
            <Pill label="Neutral" tone="neutral" />
            <Pill label="Primary" tone="primary" />
            <Pill label="Success" tone="success" />
            <Pill label="Danger" tone="danger" />
            <WinnerBadge label="Option B Wins" />
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            SegmentedControl
          </Text>
          <SegmentedControl
            options={[
              { label: 'Option A', value: 'a' },
              { label: 'Option B', value: 'b' },
            ]}
            value={segment}
            onChange={setSegment}
            accessibilityLabel="Demo options"
          />
        </Card>

        <Card style={styles.sectionCard}>
          <Text
            style={[
              styles.groupTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            NumberField & SliderField
          </Text>
          <NumberField
            label="Purchase Price"
            value={price}
            onChangeValue={setPrice}
            prefix="$"
            min={0}
            max={500000}
            helpText="Total upfront price including taxes."
          />
          <SliderField
            label="Ownership Years"
            value={years}
            onChangeValue={setYears}
            min={1}
            max={10}
            step={1}
            suffix="yrs"
          />
        </Card>

        <EmptyState
          icon={<Sparkles size={22} color={colors.primary} />}
          title="EmptyState Preview"
          body="Used when history is empty or a list has no items yet."
          actionLabel="Back Home"
          onAction={() => router.push('/')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: spacing[4],
  },
  sectionCard: {
    gap: spacing[3],
  },
  groupTitle: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
