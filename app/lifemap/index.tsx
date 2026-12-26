import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Compass, Copy, Plus, Trash2 } from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  MechanicalToggle,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { EditorialHeader } from '@/src/design-system';
import { TwinHorizonYears } from '@/src/engine/decisionTwin';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const HORIZONS: { label: string; value: string }[] = [
  { label: '1Y', value: '1' },
  { label: '3Y', value: '3' },
  { label: '5Y', value: '5' },
  { label: '10Y', value: '10' },
];

export default function LifeMapHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { currency } = useSettingsStore();
  const { lifeMaps, createLifeMap, duplicateLifeMap, deleteLifeMap } =
    useLifeMapStore();

  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState('3');
  const [useDemo, setUseDemo] = useState(true);

  const handleCreate = () => {
    const ws = createLifeMap(
      title.trim() || 'Life Portfolio',
      currency,
      Number(horizon) as TwinHorizonYears,
      useDemo,
    );
    setTitle('');
    router.push(`/lifemap/${ws.id}` as never);
  };

  return (
    <Screen>
      <EditorialHeader
        eyebrow="LIFEMAP · PORTFOLIO INTELLIGENCE"
        title="LifeMap"
        subtitle="Connect multiple Decision Studio & Decision Twin choices on one timeline to detect cash-flow collisions, runway pressure, and optimal timing."
        breadcrumbs={[
          { label: 'Command Centre', href: '/app' },
          { label: 'LifeMap' },
        ]}
      />

      <Card variant="instrument" style={styles.composer}>
        <View style={styles.composerHead}>
          <Compass size={17} color={colors.accent} />
          <Text
            style={[
              styles.composerTag,
              { color: colors.accent, fontFamily: typography.fonts.semibold },
            ]}
          >
            NEW LIFEMAP PORTFOLIO
          </Text>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Portfolio title (e.g., 2026 Move + Car + Course)"
          placeholderTextColor={colors.textMutedOnInstrument}
          style={[
            styles.input,
            {
              color: colors.textOnInstrument,
              borderColor: '#2E3330',
              backgroundColor: '#1E2220',
            },
          ]}
        />

        <SegmentedControl
          options={HORIZONS}
          value={horizon}
          onChange={setHorizon}
          accessibilityLabel="LifeMap horizon"
        />

        <MechanicalToggle
          label="Start with illustrative baseline"
          value={useDemo}
          onChange={setUseDemo}
          onLabel="DEMO"
          offLabel="BLANK"
        />

        <Button
          label="Create LifeMap Portfolio"
          onPress={handleCreate}
          icon={<Plus size={16} color={colors.onPrimary} />}
          fullWidth
        />
      </Card>

      <SectionHeader
        title="Saved Portfolios"
        subtitle={`${lifeMaps.length} portfolio${lifeMaps.length === 1 ? '' : 's'}`}
      />

      {lifeMaps.length === 0 ? (
        <EmptyState
          icon={<Compass size={24} color={colors.textMuted} />}
          title="No LifeMap portfolios yet"
          body="Create a LifeMap above and add existing Decision Studio or Decision Twin decisions without modifying the originals."
        />
      ) : (
        <View style={styles.list}>
          {lifeMaps.map((lm) => (
            <Card key={lm.id} style={styles.card}>
              <Pressable
                onPress={() => router.push(`/lifemap/${lm.id}` as never)}
                style={styles.main}
              >
                <View style={styles.badges}>
                  <Pill label={`${lm.horizonYears} YEARS`} tone="neutral" />
                  <Pill label={lm.currency} tone="accent" />
                </View>
                <Text
                  style={[
                    styles.title,
                    { color: colors.text, fontFamily: typography.fonts.bold },
                  ]}
                >
                  {lm.title}
                </Text>
                <Text
                  style={[
                    styles.meta,
                    {
                      color: colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {lm.entries.length} linked decision
                  {lm.entries.length === 1 ? '' : 's'}
                </Text>
              </Pressable>

              <View style={styles.actions}>
                <Button
                  label="Open"
                  variant="secondary"
                  onPress={() => router.push(`/lifemap/${lm.id}` as never)}
                />
                <Pressable
                  onPress={() => {
                    const copy = duplicateLifeMap(lm.id);
                    if (copy) router.push(`/lifemap/${copy.id}` as never);
                  }}
                  accessibilityLabel="Duplicate LifeMap"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Copy size={15} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => deleteLifeMap(lm.id)}
                  accessibilityLabel="Delete LifeMap"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Trash2 size={15} color={colors.danger} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  composer: {
    gap: spacing[3],
    marginBottom: spacing[6],
  },
  composerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  composerTag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.sizes.md,
  },
  list: {
    gap: spacing[3],
    marginTop: spacing[3],
  },
  card: {
    gap: spacing[3],
  },
  main: {
    gap: spacing[1],
  },
  badges: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  title: {
    fontSize: typography.sizes.lg,
  },
  meta: {
    fontSize: typography.sizes.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  iconBtn: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[2],
  },
});
