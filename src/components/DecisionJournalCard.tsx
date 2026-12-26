import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { DecisionFollowUp, FollowUpStatus } from '@/src/services/storage';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { Button } from './Button';
import { Card } from './Card';
import { NumberField } from './NumberField';
import { Pill } from './Pill';
import { SegmentedControl } from './SegmentedControl';

interface DecisionJournalCardProps {
  initialFollowUp?: DecisionFollowUp;
  currency: string;
  onSaveFollowUp: (next: DecisionFollowUp) => void;
}

const STATUS_OPTIONS: { label: string; value: FollowUpStatus }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Chose A', value: 'chose_a' },
  { label: 'Chose B', value: 'chose_b' },
  { label: 'Skipped', value: 'skipped' },
];

export function DecisionJournalCard({
  initialFollowUp,
  currency,
  onSaveFollowUp,
}: DecisionJournalCardProps) {
  const { colors } = useTheme();
  const [status, setStatus] = useState<FollowUpStatus>(
    initialFollowUp?.status ?? 'pending',
  );
  const [actualCost, setActualCost] = useState(
    initialFollowUp?.actualCost ?? 0,
  );
  const [actualSavings, setActualSavings] = useState(
    initialFollowUp?.actualSavings ?? 0,
  );
  const [journalNote, setJournalNote] = useState(
    initialFollowUp?.journalNote ?? '',
  );
  const [savedFlag, setSavedFlag] = useState(false);

  const handleSave = () => {
    onSaveFollowUp({
      status,
      actualCost,
      actualSavings,
      journalNote: journalNote.trim() || undefined,
    });
    setSavedFlag(true);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Text
          style={[
            styles.tag,
            { color: colors.primary, fontFamily: typography.fonts.semibold },
          ]}
        >
          DECISION JOURNAL & OUTCOME
        </Text>
        {savedFlag ? (
          <Pill
            label="Updated"
            tone="success"
            icon={<Check size={12} color={colors.success} />}
          />
        ) : null}
      </View>

      <SegmentedControl
        options={STATUS_OPTIONS}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setSavedFlag(false);
        }}
        accessibilityLabel="Decision outcome status"
      />

      <View style={styles.numRow}>
        <View style={styles.numCol}>
          <NumberField
            label="Actual Cost"
            value={actualCost}
            onChangeValue={(v) => {
              setActualCost(v);
              setSavedFlag(false);
            }}
            prefix={currency}
            min={0}
          />
        </View>
        <View style={styles.numCol}>
          <NumberField
            label="Money Saved"
            value={actualSavings}
            onChangeValue={(v) => {
              setActualSavings(v);
              setSavedFlag(false);
            }}
            prefix={currency}
            min={0}
          />
        </View>
      </View>

      <TextInput
        value={journalNote}
        onChangeText={(txt) => {
          setJournalNote(txt);
          setSavedFlag(false);
        }}
        multiline
        placeholder="Reflection note (e.g. Chose Option B, saved on commute)..."
        placeholderTextColor={colors.textMuted}
        accessibilityLabel="Decision journal note"
        style={[
          styles.noteInput,
          {
            color: colors.text,
            borderColor: colors.border,
            backgroundColor: colors.surfaceAlt,
            fontFamily: typography.fonts.regular,
          },
        ]}
      />

      <Button label="Save Journal & Outcome" variant="secondary" onPress={handleSave} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing[3],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  numRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  numCol: {
    flex: 1,
    minWidth: 130,
  },
  noteInput: {
    minHeight: 72,
    borderRadius: radius.input,
    borderWidth: 1,
    padding: spacing[3],
    fontSize: typography.sizes.sm,
    textAlignVertical: 'top',
  },
});
