import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { TrueDealLogo } from '@/src/components/marketing/TrueDealLogo';
import { dsLayout, useReducedMotion } from '@/src/design-system';
import { useAuthStore } from '@/src/store/authStore';

type AuthTab = 'signin' | 'signup' | 'forgot' | 'reset';

const EXAMPLES = [
  'Job offer vs. relocation',
  'Buy vs. lease',
  'Laptop vs. budget model.',
];

function GoogleMark() {
  return (
    <Svg width={17} height={17} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.2-1.5 3.6-5.5 3.6-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.1 14.6 2 12 2 6.5 2 2 6.5 2 12s4.5 10 10 10c5.8 0 9.6-4.1 9.6-9.8 0-.7-.1-1.2-.2-1.7H12z"
      />
    </Svg>
  );
}

interface FloatingFieldProps {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words';
  disabled?: boolean;
  errorText?: string | null;
  testID?: string;
  accessibilityLabel?: string;
  rightSlot?: React.ReactNode;
}

function FloatingField({
  label,
  value,
  onChangeText,
  secureTextEntry,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  disabled,
  errorText,
  testID,
  accessibilityLabel,
  rightSlot,
}: FloatingFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={fieldStyles.wrap}>
      <View style={fieldStyles.labelRow}>
        <Text
          style={[
            fieldStyles.label,
            focused ? { color: '#E47411' } : undefined,
            errorText ? { color: '#E55A47' } : undefined,
          ]}
        >
          {label}
        </Text>
      </View>
      <View
        style={[
          fieldStyles.inputBox,
          focused ? fieldStyles.inputBoxFocused : undefined,
          errorText ? fieldStyles.inputBoxError : undefined,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          editable={!disabled}
          testID={testID}
          accessibilityLabel={accessibilityLabel ?? label}
          placeholder=""
          placeholderTextColor="#6D7570"
          style={fieldStyles.input}
        />
        {rightSlot ? <View style={fieldStyles.rightSlot}>{rightSlot}</View> : null}
      </View>
      {focused ? <View style={fieldStyles.focusLine} /> : null}
      {errorText ? <Text style={fieldStyles.errorText}>{errorText}</Text> : null}
    </View>
  );
}

export default function AuthScreen() {
  const { mode: routeMode } = useLocalSearchParams<{ mode?: string }>();
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const reducedMotion = useReducedMotion();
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
  const [showPassword, setShowPassword] = useState(false);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [emptyFields, setEmptyFields] = useState<{
    displayName?: boolean;
    email?: boolean;
    password?: boolean;
  }>({});
  const [successDone, setSuccessDone] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => {
      setExampleIdx((i) => (i + 1) % EXAMPLES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const strengthScore =
    password.length === 0
      ? 0
      : password.length < 6
        ? 1
        : password.length < 10
          ? 2
          : 3;

  const handleSubmit = async () => {
    const nextEmpty: typeof emptyFields = {};
    if (tab === 'signup' && !displayName.trim()) nextEmpty.displayName = true;
    if (tab !== 'reset' && !email.trim()) nextEmpty.email = true;
    if (tab !== 'forgot' && !password.trim()) nextEmpty.password = true;
    setEmptyFields(nextEmpty);
    if (Object.keys(nextEmpty).length > 0) return;

    if (tab === 'signin') {
      const ok = await signIn(email, password);
      if (ok) {
        setSuccessDone(true);
        setTimeout(() => router.replace('/app' as never), reducedMotion ? 0 : 450);
      }
    } else if (tab === 'signup') {
      await signUp(email, password, displayName);
    } else if (tab === 'forgot') {
      await sendPasswordReset(email);
      setForgotSent(true);
    } else if (tab === 'reset') {
      const ok = await resetPassword(password);
      if (ok) {
        setSuccessDone(true);
        setTimeout(() => router.replace('/app' as never), reducedMotion ? 0 : 450);
      }
    }
  };

  const tabOptions: { label: string; value: AuthTab }[] = [
    { label: 'Sign In', value: 'signin' },
    { label: 'Create Account', value: 'signup' },
    { label: 'Forgot', value: 'forgot' },
  ];

  return (
    <SafeAreaView style={styles.root}>
      <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
        {/* Atmospheric Blueprint Brand Panel */}
        <View
          style={[
            styles.brandPanel,
            isDesktop ? styles.brandPanelDesktop : styles.brandPanelMobile,
          ]}
        >
          {isDesktop ? (
            <View style={styles.blueprintBg} pointerEvents="none">
              <Svg width="100%" height="100%" viewBox="0 0 600 760" preserveAspectRatio="none">
                {[120, 240, 360, 480, 600].map((y) => (
                  <Line
                    key={`h-${y}`}
                    x1="0"
                    y1={y}
                    x2="600"
                    y2={y}
                    stroke="#1D2420"
                    strokeWidth="1"
                  />
                ))}
                {[120, 240, 360, 480].map((x) => (
                  <Line
                    key={`v-${x}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2="760"
                    stroke="#1D2420"
                    strokeWidth="1"
                  />
                ))}
                <Path
                  d="M 0 540 Q 220 490 360 360 T 600 180"
                  fill="none"
                  stroke="#E47411"
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />
                <Path
                  d="M 0 380 Q 220 390 360 360 T 600 320"
                  fill="none"
                  stroke="#B2BAB5"
                  strokeWidth="1.2"
                  strokeOpacity="0.3"
                  strokeDasharray="4 5"
                />
                <Circle cx="360" cy="360" r="5" fill="#E47411" />
              </Svg>
            </View>
          ) : null}

          <View style={styles.brandTop}>
            <Pressable
              onPress={() => router.push('/' as never)}
              accessibilityRole="link"
              accessibilityLabel="Back to TrueDeal"
            >
              <TrueDealLogo />
            </Pressable>
          </View>

          <View style={styles.brandContent}>
            <Text
              style={[
                isDesktop ? styles.brandHeadlineDesktop : styles.brandHeadlineMobile,
              ]}
            >
              See the{' '}
              <Text style={styles.serifAccent}>flip point</Text> before you
              commit.
            </Text>
            {isDesktop ? (
              <Text style={styles.rotatingExample} accessibilityLiveRegion="polite">
                {EXAMPLES[exampleIdx]}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Focused Auth Form Panel */}
        <ScrollView
          style={styles.formScroll}
          contentContainerStyle={[
            styles.formScrollContent,
            isDesktop && styles.formScrollDesktop,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.formContainer}>
            <Text style={styles.eyebrow}>ACCOUNT ACCESS</Text>
            <Text style={styles.formTitle}>
              {tab === 'signup'
                ? 'Create your account.'
                : tab === 'forgot'
                  ? 'Reset your password.'
                  : tab === 'reset'
                    ? 'Set a new password.'
                    : 'Sign in to TrueDeal.'}
            </Text>

            {!configured ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>
                  Cloud sign-in is not configured in this build. Guest mode
                  remains fully available.
                </Text>
              </View>
            ) : null}

            {/* Animated Segmented Control */}
            <View style={styles.segmented} accessibilityRole="tablist">
              {tabOptions.map((opt) => {
                const active = (tab === 'reset' ? 'signin' : tab) === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      clearMessages();
                      setEmptyFields({});
                      setForgotSent(false);
                      setTab(opt.value);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    style={[
                      styles.segmentItem,
                      active ? styles.segmentActive : undefined,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active ? styles.segmentTextActive : undefined,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {tab === 'forgot' && forgotSent ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={18} color="#2E8B67" />
                <Text style={styles.successText}>
                  If an account exists for that email, a password reset link has
                  been sent.
                </Text>
              </View>
            ) : null}

            {successDone ? (
              <View style={styles.successBanner}>
                <CheckCircle2 size={18} color="#2E8B67" />
                <Text style={styles.successText}>
                  Signed in successfully. Opening TrueDeal…
                </Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            {notice ? (
              <View style={styles.successBanner} accessibilityLiveRegion="polite">
                <Text style={styles.successText}>{notice}</Text>
              </View>
            ) : null}

            <View style={styles.fieldsStack}>
              {tab === 'signup' ? (
                <FloatingField
                  label="Display name"
                  value={displayName}
                  onChangeText={(t) => {
                    setDisplayName(t);
                    if (emptyFields.displayName) {
                      setEmptyFields((s) => ({ ...s, displayName: false }));
                    }
                  }}
                  disabled={loading}
                  errorText={
                    emptyFields.displayName ? 'Enter your display name.' : null
                  }
                  accessibilityLabel="Display name"
                />
              ) : null}

              {tab !== 'reset' ? (
                <FloatingField
                  label="Email address"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    if (emptyFields.email) {
                      setEmptyFields((s) => ({ ...s, email: false }));
                    }
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  disabled={loading}
                  errorText={
                    emptyFields.email ? 'Enter your email address.' : null
                  }
                  accessibilityLabel="Email address"
                />
              ) : null}

              {tab !== 'forgot' ? (
                <>
                  <FloatingField
                    label={tab === 'reset' ? 'New password' : 'Password'}
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      if (emptyFields.password) {
                        setEmptyFields((s) => ({ ...s, password: false }));
                      }
                    }}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    disabled={loading}
                    errorText={
                      emptyFields.password ? 'Enter your password.' : null
                    }
                    accessibilityLabel="Password"
                    rightSlot={
                      <Pressable
                        onPress={() => setShowPassword((s) => !s)}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        hitSlop={8}
                      >
                        {showPassword ? (
                          <EyeOff size={17} color="#B2BAB5" />
                        ) : (
                          <Eye size={17} color="#B2BAB5" />
                        )}
                      </Pressable>
                    }
                  />

                  {tab === 'signup' ? (
                    <View style={styles.strengthWrap}>
                      <View style={styles.strengthBars}>
                        {[1, 2, 3].map((lvl) => (
                          <View
                            key={lvl}
                            style={[
                              styles.strengthSeg,
                              {
                                backgroundColor:
                                  strengthScore >= lvl
                                    ? strengthScore === 1
                                      ? '#E55A47'
                                      : strengthScore === 2
                                        ? '#E47411'
                                        : '#2E8B67'
                                    : '#242926',
                              },
                            ]}
                          />
                        ))}
                      </View>
                      <Text style={styles.strengthLabel}>
                        {password.length === 0
                          ? 'Minimum 6 characters'
                          : password.length < 6
                            ? 'Too short (min 6 characters)'
                            : password.length < 10
                              ? 'Meets requirement'
                              : 'Strong length'}
                      </Text>
                    </View>
                  ) : null}
                </>
              ) : null}
            </View>

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={loading || !configured}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.primaryBtn,
                (loading || !configured) && styles.primaryBtnDisabled,
                pressed && !loading && { transform: [{ scale: 0.985 }] },
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#020202" size="small" />
              ) : (
                <Text style={styles.primaryBtnText}>
                  {tab === 'signin'
                    ? 'Sign In'
                    : tab === 'signup'
                      ? 'Create Account'
                      : tab === 'forgot'
                        ? 'Send Reset Link'
                        : 'Update Password'}
                </Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              onPress={() => void signInGoogle()}
              disabled={loading || !configured}
              accessibilityRole="button"
              style={[
                styles.googleBtn,
                (loading || !configured) && { opacity: 0.5 },
              ]}
            >
              <GoogleMark />
              <Text style={styles.googleText}>Continue with Google</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                continueAsGuest();
                router.replace('/app' as never);
              }}
              accessibilityRole="button"
              style={styles.guestLink}
            >
              <Smartphone size={15} color="#B2BAB5" />
              <Text style={styles.guestText}>
                Continue as Guest (local device only)
              </Text>
            </Pressable>

            <View style={styles.privacyRow}>
              <ShieldCheck size={14} color="#2E8B67" />
              <Text style={styles.privacyText}>
                Guest decisions remain on this device. Signing in never uploads
                local records without explicit approval.
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: '#B2BAB5',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  inputBox: {
    minHeight: 48,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#2B302C',
    backgroundColor: '#0E100E',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputBoxFocused: {
    borderColor: '#E47411',
  },
  inputBoxError: {
    borderColor: '#E55A47',
  },
  input: {
    flex: 1,
    color: '#F9F7DB',
    fontSize: 15,
    paddingVertical: 10,
  },
  rightSlot: {
    paddingLeft: 8,
  },
  focusLine: {
    height: 2,
    width: 44,
    backgroundColor: '#E47411',
    borderRadius: 1,
  },
  errorText: {
    color: '#E55A47',
    fontSize: 12,
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#020202',
  },
  shell: {
    flex: 1,
    flexDirection: 'column',
  },
  shellDesktop: {
    flexDirection: 'row',
  },
  brandPanel: {
    backgroundColor: '#060807',
    borderColor: '#1E221F',
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'space-between',
  },
  brandPanelDesktop: {
    flex: 1.05,
    borderRightWidth: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
  },
  brandPanelMobile: {
    minHeight: 170,
    borderBottomWidth: 1,
  },
  blueprintBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  brandTop: {
    zIndex: 2,
  },
  brandContent: {
    zIndex: 2,
    gap: 16,
    maxWidth: 460,
  },
  brandHeadlineDesktop: {
    color: '#F9F7DB',
    fontSize: 52,
    lineHeight: 54,
    letterSpacing: -1.6,
    fontWeight: '800',
  },
  brandHeadlineMobile: {
    color: '#F9F7DB',
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.6,
    fontWeight: '800',
  },
  serifAccent: {
    fontStyle: 'italic',
    fontWeight: '400',
    ...(Platform.OS === 'web'
      ? { fontFamily: 'Georgia, "Times New Roman", serif' }
      : {}),
  },
  rotatingExample: {
    color: '#E47411',
    fontSize: 13,
    fontFamily: 'monospace',
    letterSpacing: 0.6,
  },
  formScroll: {
    flex: 1,
    backgroundColor: '#020202',
  },
  formScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  formScrollDesktop: {
    justifyContent: 'center',
    paddingHorizontal: 56,
  },
  formContainer: {
    width: '100%',
    maxWidth: 420,
    gap: 18,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  formTitle: {
    color: '#F9F7DB',
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
    fontWeight: '800',
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#0E100E',
    borderWidth: 1,
    borderColor: '#232724',
    borderRadius: 6,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 38,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: '#E47411',
  },
  segmentText: {
    color: '#B2BAB5',
    fontSize: 12.5,
    fontWeight: '600',
  },
  segmentTextActive: {
    color: '#020202',
    fontWeight: '700',
  },
  fieldsStack: {
    gap: 14,
  },
  strengthWrap: {
    gap: 5,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 6,
  },
  strengthSeg: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  strengthLabel: {
    color: '#8D9590',
    fontSize: 11,
    fontFamily: 'monospace',
  },
  errorBanner: {
    backgroundColor: 'rgba(229,90,71,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(229,90,71,0.35)',
    borderRadius: 6,
    padding: 12,
  },
  errorBannerText: {
    color: '#E55A47',
    fontSize: 13,
    lineHeight: 19,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(46,139,103,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(46,139,103,0.38)',
    borderRadius: 6,
    padding: 12,
  },
  successText: {
    color: '#7CE0B6',
    fontSize: 13,
    lineHeight: 19,
    flex: 1,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 6,
    backgroundColor: '#E47411',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnDisabled: {
    opacity: 0.45,
  },
  primaryBtnText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#232724',
  },
  dividerText: {
    color: '#7C847F',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  googleBtn: {
    minHeight: 46,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#303632',
    backgroundColor: '#0E100E',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: {
    color: '#F9F7DB',
    fontSize: 14,
    fontWeight: '600',
  },
  guestLink: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  guestText: {
    color: '#B2BAB5',
    fontSize: 13.5,
    fontWeight: '600',
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 4,
  },
  privacyText: {
    color: '#78807B',
    fontSize: 11.5,
    lineHeight: 17,
    flex: 1,
  },
});
