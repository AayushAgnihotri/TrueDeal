import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Calculator } from 'lucide-react-native';
import { en } from '@/src/i18n/en';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const NAV_ITEMS = [
  { label: en.nav.home, path: '/' as const },
  { label: en.nav.history, path: '/history' as const },
  { label: en.nav.settings, path: '/settings' as const },
];

export function TopNav() {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const currency = useSettingsStore((s) => s.currency);
  const authMode = useAuthStore((s) => s.mode);
  const profile = useAuthStore((s) => s.profile);
  const syncStatusLabel = useSyncStore((s) => s.statusLabel);
  const syncOnline = useSyncStore((s) => s.online);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.inner}>
        <Pressable
          onPress={() => router.push('/')}
          accessibilityRole="link"
          accessibilityLabel={en.app.name}
          style={styles.brand}
        >
          <View
            style={[
              styles.logoBox,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Calculator size={18} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.brandText,
              { color: colors.text, fontFamily: typography.fonts.bold },
            ]}
          >
            {en.app.name}
          </Text>
        </Pressable>

        <View style={styles.links}>
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? pathname === '/' || pathname === '/index'
                : pathname.startsWith(item.path);
            return (
              <Pressable
                key={item.path}
                onPress={() => router.push(item.path)}
                accessibilityRole="link"
                accessibilityState={{ selected: active }}
                style={[
                  styles.link,
                  active
                    ? { backgroundColor: colors.primarySoft }
                    : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.linkText,
                    {
                      color: active ? colors.primary : colors.textMuted,
                      fontFamily: active
                        ? typography.fonts.semibold
                        : typography.fonts.medium,
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => router.push('/auth' as never)}
            accessibilityRole="button"
            accessibilityLabel={
              authMode === 'authenticated'
                ? `Signed in as ${profile?.display_name || 'Account'}`
                : 'Sign in or continue as guest'
            }
            style={[
              styles.link,
              {
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor:
                  authMode === 'authenticated'
                    ? colors.primarySoft
                    : colors.surfaceAlt,
              },
            ]}
          >
            <Text
              style={[
                styles.linkText,
                {
                  color:
                    authMode === 'authenticated' ? colors.primary : colors.text,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              {authMode === 'authenticated'
                ? `${profile?.display_name || 'Account'} · ${syncOnline ? syncStatusLabel.replace('_', ' ') : 'offline'}`
                : 'Guest'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            accessibilityLabel={`Change currency (current ${currency})`}
            style={[
              styles.link,
              {
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceAlt,
              },
            ]}
          >
            <Text
              style={[
                styles.linkText,
                {
                  color: colors.text,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              {currency}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderBottomWidth: 1,
    paddingHorizontal: spacing[4],
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[4],
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: layout.minTouchTarget,
  },
  logoBox: {
    width: 32,
    height: 32,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  link: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing[3],
    borderRadius: radius.input,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
