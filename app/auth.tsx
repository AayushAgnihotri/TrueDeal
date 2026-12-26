import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react-native';
import {
  Button,
  Card,
  Pill,
  Screen,
  SectionHeader,
  SegmentedControl,
} from '@/src/components';
import { useAuthStore } from '@/src/store/authStore';
import { radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type AuthTab = 'signin' | 'signup' | 'forgot' | 'reset';

export default function AuthScreen() {
  const { mode: routeMode } = useLocalSearchParams<{ mode?: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const {
    configured,
    loading,
    error,
    notice,
    continueAsGuest,
    signIn,
    signUp,
    signInGoogle,
    sendPasswordReset,
    resetPassword,
    clearMessages,
  } = useAuthStore();

  const [tab, setTab] = useState<AuthTab>(
    routeMode === 'reset'
      ? 'reset'
      : routeMode === 'signup'
        ? 'signup'
        : 'signin',
  );
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async () => {
    if (tab === 'signin') {
      const ok = await signIn(email, password);
      if (ok) router.replace('/');
    } else if (tab === 'signup') {
      await signUp(email, password, displayName);
    } else if (tab === 'forgot') {
      await sendPasswordReset(email);
    } else if (tab === 'reset') {
      const ok = await resetPassword(password);
      if (ok) router.replace('/');
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Pill label="TRUEDEAL ACCOUNT · OPTIONAL" tone="accent" />
        <SectionHeader
          title="Welcome to TrueDeal"
          subtitle="Continue as a guest with local storage, or sign in with your TrueDeal account."
        />
      </View>

      {!configured ? (
        <Card style={styles.card}>
          <Text
            style={[
              styles.warnText,
              { color: colors.danger, fontFamily: typography.fonts.medium },
            ]}
          >
            Supabase credentials are missing in .env.local. Guest mode remains
            fully available.
          </Text>
        </Card>
      ) : null}

      <Card variant="instrument" style={styles.card}>
        <SegmentedControl
          options={[
            { label: 'Sign In', value: 'signin' },
            { label: 'Create Account', value: 'signup' },
            { label: 'Forgot', value: 'forgot' },
          ]}
          value={tab === 'reset' ? 'signin' : tab}
          onChange={(v) => {
            clearMessages();
            setTab(v as AuthTab);
          }}
          accessibilityLabel="Authentication mode"
        />

        {tab === 'signup' ? (
          <TextInput
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="Display name"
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
        ) : null}

        {tab !== 'reset' ? (
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email address"
            placeholderTextColor={colors.textMutedOnInstrument}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[
              styles.input,
              {
                color: colors.textOnInstrument,
                borderColor: '#2E3330',
                backgroundColor: '#1E2220',
              },
            ]}
          />
        ) : null}

        {tab === 'signin' || tab === 'signup' || tab === 'reset' ? (
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder={tab === 'reset' ? 'New password' : 'Password'}
            placeholderTextColor={colors.textMutedOnInstrument}
            secureTextEntry
            style={[
              styles.input,
              {
                color: colors.textOnInstrument,
                borderColor: '#2E3330',
                backgroundColor: '#1E2220',
              },
            ]}
          />
        ) : null}

        {error ? (
          <Text style={[styles.msgText, { color: colors.danger }]}>{error}</Text>
        ) : null}
        {notice ? (
          <Text style={[styles.msgText, { color: colors.accent }]}>{notice}</Text>
        ) : null}

        <Button
          label={
            loading
              ? 'Please wait...'
              : tab === 'signin'
                ? 'Sign In'
                : tab === 'signup'
                  ? 'Create Account'
                  : tab === 'forgot'
                    ? 'Send Reset Link'
                    : 'Update Password'
          }
          disabled={loading}
          onPress={handleSubmit}
          icon={
            tab === 'signup' ? (
              <UserPlus size={16} color={colors.onPrimary} />
            ) : (
              <LogIn size={16} color={colors.onPrimary} />
            )
          }
          fullWidth
        />

        {tab === 'signin' || tab === 'signup' ? (
          <Button
            label="Continue with Google"
            variant="secondary"
            disabled={loading}
            onPress={() => void signInGoogle()}
            fullWidth
          />
        ) : null}
      </Card>

      <Card style={styles.guestCard}>
        <View style={styles.guestRow}>
          <ShieldCheck size={18} color={colors.primary} />
          <Text
            style={[
              styles.guestTitle,
              { color: colors.text, fontFamily: typography.fonts.semibold },
            ]}
          >
            Prefer offline-first?
          </Text>
        </View>
        <Text
          style={[
            styles.guestBody,
            { color: colors.textMuted, fontFamily: typography.fonts.regular },
          ]}
        >
          Your existing local calculators, Decision Studio, Decision Twin,
          LifeMap, and Opportunity Radar data remain preserved on this device.
        </Text>
        <Button
          label="Continue as Guest"
          variant="secondary"
          onPress={() => {
            continueAsGuest();
            router.replace('/');
          }}
          fullWidth
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing[2],
    marginBottom: spacing[4],
  },
  card: {
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.sizes.sm,
  },
  msgText: {
    fontSize: typography.sizes.xs,
  },
  warnText: {
    fontSize: typography.sizes.xs,
  },
  guestCard: {
    gap: spacing[2],
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  guestTitle: {
    fontSize: typography.sizes.md,
  },
  guestBody: {
    fontSize: typography.sizes.xs,
    lineHeight: typography.lineHeights.xs,
  },
});
