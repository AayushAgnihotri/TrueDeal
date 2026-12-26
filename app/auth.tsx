import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LogIn, ShieldCheck, UserPlus } from 'lucide-react-native';
import {
  Button,
  Pill,
  Screen,
  SegmentedControl,
} from '@/src/components';
import {
  dsLayout,
  dsTypography,
  InstrumentPanel,
  InteractiveDecisionInstrument,
} from '@/src/design-system';
import { useAuthStore } from '@/src/store/authStore';
import { radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

type AuthTab = 'signin' | 'signup' | 'forgot' | 'reset';

export default function AuthScreen() {
  const { mode: routeMode } = useLocalSearchParams<{ mode?: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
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
      if (ok) router.replace('/app' as never);
    } else if (tab === 'signup') {
      await signUp(email, password, displayName);
    } else if (tab === 'forgot') {
      await sendPasswordReset(email);
    } else if (tab === 'reset') {
      const ok = await resetPassword(password);
      if (ok) router.replace('/app' as never);
    }
  };

  return (
    <Screen hideSidebar>
      <View style={[styles.split, isDesktop && styles.splitDesktop]}>
        {/* Left Ink Decision Showcase */}
        <InstrumentPanel
          tone="instrument"
          accentBar="amber"
          style={[styles.leftCol, isDesktop && styles.leftColDesktop]}
        >
          <View style={styles.leftHeader}>
            <Pill label="TRUEDEAL · THE ART OF BETTER DECISIONS" tone="accent" />
            <Text
              style={[
                isDesktop
                  ? dsTypography.displayOversized
                  : dsTypography.editorialTitle,
                { color: colors.textOnInstrument },
              ]}
            >
              See the flip point before you commit.
            </Text>
            <Text
              style={[
                dsTypography.body,
                { color: colors.textMutedOnInstrument, maxWidth: 480 },
              ]}
            >
              Every purchase, job offer, or relocation hides recurring trade-offs.
              Test the live instrument below before signing in.
            </Text>
          </View>

          <InteractiveDecisionInstrument compact />

          <View style={styles.valueList}>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              01 · Deterministic financial engines — never invented by AI
            </Text>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              02 · Local-first speed — continue as guest with zero lock-in
            </Text>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              03 · Optional encrypted cloud sync across your devices
            </Text>
          </View>
        </InstrumentPanel>

        {/* Right Minimal Editorial Authentication Panel */}
        <InstrumentPanel
          tone="editorial"
          style={[styles.rightCol, isDesktop && styles.rightColDesktop]}
        >
          <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
            ACCOUNT ACCESS
          </Text>
          <Text style={[dsTypography.editorialTitle, { color: colors.text }]}>
            {tab === 'signup'
              ? 'Create your account'
              : tab === 'forgot'
                ? 'Reset password'
                : tab === 'reset'
                  ? 'Set new password'
                  : 'Sign in to TrueDeal'}
          </Text>
          <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
            Sign in to synchronize decisions, or continue locally as a guest.
          </Text>

          {!configured ? (
            <View
              style={[
                styles.alertBox,
                { borderColor: colors.danger, backgroundColor: colors.surfaceAlt },
              ]}
            >
              <Text style={[dsTypography.caption, { color: colors.danger }]}>
                Supabase credentials are missing in .env.local. Guest mode
                remains fully available.
              </Text>
            </View>
          ) : null}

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
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
          ) : null}

          {tab !== 'reset' ? (
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email address"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
          ) : null}

          {tab !== 'forgot' ? (
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={
                tab === 'reset' ? 'New password (min 6 chars)' : 'Password'
              }
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[
                styles.input,
                {
                  color: colors.text,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceAlt,
                },
              ]}
            />
          ) : null}

          {error ? (
            <Text style={[dsTypography.caption, { color: colors.danger }]}>
              {error}
            </Text>
          ) : null}
          {notice ? (
            <Text style={[dsTypography.caption, { color: colors.success }]}>
              {notice}
            </Text>
          ) : null}

          <Button
            label={
              loading
                ? 'Working...'
                : tab === 'signin'
                  ? 'Sign In'
                  : tab === 'signup'
                    ? 'Create Account'
                    : tab === 'forgot'
                      ? 'Send Reset Email'
                      : 'Update Password'
            }
            disabled={loading || !configured}
            onPress={() => void handleSubmit()}
            icon={
              tab === 'signup' ? (
                <UserPlus size={16} color={colors.onPrimary} />
              ) : (
                <LogIn size={16} color={colors.onPrimary} />
              )
            }
          />

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
              OR
            </Text>
            <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          </View>

          <Button
            label="Continue with Google"
            variant="secondary"
            disabled={loading || !configured}
            onPress={() => void signInGoogle()}
          />

          <Button
            label="Continue as Guest (Local Device Only)"
            variant="ghost"
            onPress={() => {
              continueAsGuest();
              router.replace('/app' as never);
            }}
          />

          <View style={styles.privacyRow}>
            <ShieldCheck size={14} color={colors.success} />
            <Text style={[dsTypography.caption, { color: colors.textMuted, flex: 1 }]}>
              Guest decisions remain on this device. Signing in never uploads
              local records without your explicit approval in Data Migration.
            </Text>
          </View>
        </InstrumentPanel>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  split: {
    gap: spacing[6],
    marginVertical: spacing[4],
  },
  splitDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 680,
  },
  leftCol: {
    justifyContent: 'space-between',
    gap: spacing[4],
  },
  leftColDesktop: {
    flex: 1.25,
  },
  leftHeader: {
    gap: spacing[3],
    alignItems: 'flex-start',
  },
  rightCol: {
    justifyContent: 'center',
  },
  rightColDesktop: {
    flex: 0.95,
  },
  valueList: {
    gap: spacing[2],
  },
  alertBox: {
    borderWidth: 1,
    borderRadius: radius.input,
    padding: spacing[3],
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radius.input,
    paddingHorizontal: spacing[3],
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    marginTop: spacing[1],
  },
});
