import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, Sparkles, TrendingUp } from 'lucide-react-native';
import { Button, Card, Pill, Screen } from '@/src/components';
import { en } from '@/src/i18n/en';
import { useSettingsStore } from '@/src/store/settingsStore';
import { spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const CARD_ICONS = [Sparkles, TrendingUp, ShieldCheck];

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const setOnboardingDone = useSettingsStore((s) => s.setOnboardingDone);
  const [step, setStep] = useState(0);

  const cards = en.onboarding.cards;
  const current = cards[step];
  const Icon = CARD_ICONS[step];
  const isLast = step === cards.length - 1;

  const finish = () => {
    setOnboardingDone(true);
    router.replace('/app' as never);
  };

  return (
    <Screen scroll={false} hideSidebar>
      <View style={styles.container}>
        <View style={styles.topBar}>
          <Pill label={`${step + 1} / ${cards.length}`} tone="neutral" />
          <Button
            label={en.onboarding.skip}
            variant="ghost"
            onPress={finish}
          />
        </View>

        <Card variant="instrument" style={styles.card}>
          <View
            style={[
              styles.iconBox,
              { backgroundColor: '#1E2220', borderColor: '#2E3330', borderWidth: 1 },
            ]}
          >
            <Icon size={28} color={colors.accent} />
          </View>
          <Text
            style={[
              styles.title,
              {
                color: colors.textOnInstrument,
                fontFamily: typography.fonts.bold,
              },
            ]}
          >
            {current.title}
          </Text>
          <Text
            style={[
              styles.body,
              {
                color: colors.textMutedOnInstrument,
                fontFamily: typography.fonts.regular,
              },
            ]}
          >
            {current.body}
          </Text>
        </Card>

        <View style={styles.actions}>
          <Button
            label={isLast ? 'Continue as Guest' : en.onboarding.next}
            fullWidth
            onPress={() => {
              if (isLast) {
                finish();
              } else {
                setStep((s) => s + 1);
              }
            }}
          />
          {isLast ? (
            <>
              <Button
                label="Create Account"
                variant="secondary"
                fullWidth
                onPress={() => {
                  setOnboardingDone(true);
                  router.replace('/auth?mode=signup' as never);
                }}
              />
              <Button
                label="Sign In"
                variant="ghost"
                fullWidth
                onPress={() => {
                  setOnboardingDone(true);
                  router.replace('/auth?mode=signin' as never);
                }}
              />
            </>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing[6],
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  card: {
    padding: spacing[6],
    gap: spacing[3],
    alignItems: 'center',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  title: {
    fontSize: typography.sizes.xl,
    lineHeight: typography.lineHeights.xl,
    textAlign: 'center',
  },
  body: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
    textAlign: 'center',
    maxWidth: 420,
  },
  actions: {
    gap: spacing[2],
  },
});
