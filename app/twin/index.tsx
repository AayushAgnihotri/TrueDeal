import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Activity, Copy, Plus, Trash2 } from 'lucide-react-native';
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
import { useTwinStore } from '@/src/store/twinStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const HORIZONS: { label: string; value: string }[] = [
  { label: '1Y', value: '1' },
  { label: '3Y', value: '3' },
  { label: '5Y', value: '5' },
  { label: '10Y', value: '10' },
];

export default function DecisionTwinHubScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const {
    simulations,
    createStandalone,
    duplicateSimulation,
    deleteSimulation,
  } = useTwinStore();

  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<string>('3');
  const [useIllustrative, setUseIllustrative] = useState(true);

  const handleCreate = () => {
    const sim = createStandalone(
      title.trim() || 'Future Cash-Flow Twin',
      Number(horizon) as TwinHorizonYears,
      useIllustrative,
    );
    setTitle('');
    router.push(`/twin/${sim.id}` as never);
  };

  return (
    <Screen>
      <EditorialHeader
        eyebrow="DECISION TWIN · FUTURE SIMULATOR"
        title="Decision Twin"
        subtitle="Simulate how decisions evolve over 1–10 years with life events, cash flow, debt, savings, crossovers, and stress tests."
        breadcrumbs={[
          { label: 'Command Centre', href: '/app' },
          { label: 'Decision Twin' },
        ]}
      />

      <Card variant="instrument" style={styles.composer}>
        <View style={styles.composerHead}>
          <Activity size={17} color={colors.accent} />
          <Text
            style={[
              styles.composerTag,
              { color: colors.accent, fontFamily: typography.fonts.semibold },
            ]}
          >
            NEW STANDALONE SIMULATION
          </Text>
        </View>

        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Simulation title (e.g., Relocation & Savings Plan)"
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
          accessibilityLabel="Select simulation horizon"
        />

        <MechanicalToggle
          label="Start with illustrative baseline (no personal data required)"
          value={useIllustrative}
          onChange={setUseIllustrative}
          onLabel="DEMO"
          offLabel="BLANK"
        />

        <Button
          label="Launch Future Simulator"
          onPress={handleCreate}
          icon={<Plus size={16} color={colors.onPrimary} />}
          fullWidth
        />
      </Card>

      <SectionHeader
        title="Saved Simulations"
        subtitle={`${simulations.length} simulation${simulations.length === 1 ? '' : 's'} stored locally`}
      />

      {simulations.length === 0 ? (
        <EmptyState
          icon={<Activity size={24} color={colors.textMuted} />}
          title="No simulations yet"
          body="Create a standalone simulation above, or launch Decision Twin directly from any Decision Studio workspace."
        />
      ) : (
        <View style={styles.list}>
          {simulations.map((sim) => (
            <Card key={sim.id} style={styles.simCard}>
              <Pressable
                onPress={() => router.push(`/twin/${sim.id}` as never)}
                style={styles.simMain}
              >
                <View style={styles.badges}>
                  <Pill label={`${sim.horizonYears} YEARS`} tone="neutral" />
                  {sim.studioWorkspaceId ? (
                    <Pill label="LINKED TO STUDIO" tone="accent" />
                  ) : null}
                  {sim.stress.enabled ? (
                    <Pill label="STRESS ON" tone="accent" />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.simTitle,
                    { color: colors.text, fontFamily: typography.fonts.bold },
                  ]}
                >
                  {sim.title}
                </Text>
                <Text
                  style={[
                    styles.simMeta,
                    {
                      color: colors.textMuted,
                      fontFamily: typography.fonts.regular,
                    },
                  ]}
                >
                  {sim.alternatives.length} alternatives · {sim.events.length}{' '}
                  life events
                </Text>
              </Pressable>

              <View style={styles.actions}>
                <Button
                  label="Open"
                  variant="secondary"
                  onPress={() => router.push(`/twin/${sim.id}` as never)}
                />
                <Pressable
                  onPress={() => {
                    const copy = duplicateSimulation(sim.id);
                    if (copy) router.push(`/twin/${copy.id}` as never);
                  }}
                  accessibilityLabel="Duplicate simulation"
                  style={[styles.iconBtn, { borderColor: colors.border }]}
                >
                  <Copy size={15} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => deleteSimulation(sim.id)}
                  accessibilityLabel="Delete simulation"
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
  simCard: {
    gap: spacing[3],
  },
  simMain: {
    gap: spacing[1],
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  simTitle: {
    fontSize: typography.sizes.lg,
  },
  simMeta: {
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
