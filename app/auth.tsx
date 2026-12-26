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
import Svg, { Circle, Line, Path } from 'react-native-svg';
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
    <Screen hideSidebar>
      <View style={[styles.split, isDesktop && styles.splitDesktop]}>
        {/* Left Editorial Instrument Showcase */}
        <InstrumentPanel
          tone="instrument"
          accentBar="emerald"
          style={[styles.leftCol, isDesktop && styles.leftColDesktop]}
        >
          <Pill label="TRUEDEAL · THE DECISION INSTRUMENT" tone="accent" />
          <Text
            style={[
              isDesktop ? dsTypography.displayHero : dsTypography.editorialTitle,
              { color: colors.textOnInstrument },
            ]}
          >
            Decisions measured in real money and real time.
          </Text>
          <Text
            style={[
              dsTypography.body,
              { color: colors.textMutedOnInstrument, maxWidth: 460 },
            ]}
          >
            Compare competing choices, model multi-year cash flow, and inspect
            exact break-even flip points without guesswork.
          </Text>

          {/* Original SVG Competing-Alternatives Trajectory Visual */}
          <View style={styles.svgBox}>
            <Svg width="100%" height={150} viewBox="0 0 360 150">
              <Line
                x1="16"
                y1="126"
                x2="344"
                y2="126"
                stroke="#2E3834"
                strokeWidth="1"
              />
              <Line
                x1="184"
                y1="20"
                x2="184"
                y2="126"
                stroke="#E09F3E"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <Path
                d="M 16 108 Q 120 96 184 74 T 344 36"
                fill="none"
                stroke="#34A874"
                strokeWidth="2.5"
              />
              <Path
                d="M 16 52 Q 120 62 184 74 T 344 102"
                fill="none"
                stroke="#9AA39E"
                strokeWidth="2"
              />
              <Circle cx="184" cy="74" r="6" fill="#E09F3E" />
            </Svg>
            <Text style={[dsTypography.caption, { color: colors.accent }]}>
              FLIP POINT · Month 18 crossover between Option A and Option B
            </Text>
          </View>

          <View style={styles.valueList}>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              01 · Deterministic calculations — no fabricated AI estimates
            </Text>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              02 · Local-first speed — continue as guest anytime
            </Text>
            <Text style={[dsTypography.caption, { color: colors.textOnInstrument }]}>
              03 · Optional encrypted cloud sync across devices
            </Text>
          </View>
        </InstrumentPanel>

        {/* Right Authentication Panel */}
        <InstrumentPanel
          tone="editorial"
          accentBar="amber"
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
              router.replace('/');
            }}
          />

          <View style={styles.privacyRow}>
            <ShieldCheck size={14} color={colors.primary} />
            <Text style={[dsTypography.caption, { color: colors.textMuted, flex: 1 }]}>
              Guest decisions remain on this device. Signing in never uploads
              local records without your explicit approval in /migrate.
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
    minHeight: 620,
  },
  leftCol: {
    justifyContent: 'space-between',
  },
  leftColDesktop: {
    flex: 1.15,
  },
  rightCol: {
    justifyContent: 'center',
  },
  rightColDesktop: {
    flex: 1,
  },
  svgBox: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#25302C',
    backgroundColor: '#101513',
    padding: spacing[3],
    gap: spacing[2],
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
