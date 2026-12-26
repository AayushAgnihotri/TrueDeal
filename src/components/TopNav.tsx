import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Calculator, Plus, Search } from 'lucide-react-native';
import { dsLayout, dsTypography } from '@/src/design-system';
import { en } from '@/src/i18n/en';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

const QUICK_ROUTES = [
  { label: 'Command Centre', path: '/app' },
  { label: 'Decision Studio', path: '/studio' },
  { label: 'Decision Twin', path: '/twin' },
  { label: 'LifeMap Portfolio', path: '/lifemap' },
  { label: 'Opportunity Radar', path: '/radar' },
  { label: 'TrueCost Calculators', path: '/truecost' },
  { label: 'BetterDeal Comparisons', path: '/betterdeal' },
  { label: 'Decision Scanner', path: '/discover' },
  { label: 'History', path: '/history' },
  { label: 'Sync & Conflicts', path: '/sync' },
  { label: 'Cloud Migration', path: '/migrate' },
  { label: 'Settings', path: '/settings' },
];

export function TopNav() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const pathname = usePathname();
  const currency = useSettingsStore((s) => s.currency);
  const authMode = useAuthStore((s) => s.mode);
  const profile = useAuthStore((s) => s.profile);
  const syncStatusLabel = useSyncStore((s) => s.statusLabel);
  const syncOnline = useSyncStore((s) => s.online);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const showSearch = width >= dsLayout.desktopBreakpoint;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return QUICK_ROUTES.filter((r) => r.label.toLowerCase().includes(q)).slice(
      0,
      5,
    );
  }, [query]);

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
          onPress={() => router.push('/app' as never)}
          accessibilityRole="link"
          accessibilityLabel={en.app.name}
          style={styles.brand}
        >
          <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
            <Calculator size={17} color={colors.onPrimary} />
          </View>
          <View>
            <Text
              style={[
                styles.brandText,
                { color: colors.text, fontFamily: typography.fonts.bold },
              ]}
            >
              {en.app.name}
            </Text>
            <Text style={[dsTypography.eyebrow, { color: colors.textMuted, fontSize: 9 }]}>
              THE ART OF BETTER DECISIONS
            </Text>
          </View>
        </Pressable>

        {showSearch ? (
          <View style={styles.searchWrap}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: searchFocused ? colors.primary : colors.border,
                },
              ]}
            >
              <Search size={14} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                placeholder="Jump to Studio, Twin, LifeMap, TrueCost..."
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Global route search"
                style={[styles.searchInput, { color: colors.text }]}
              />
            </View>
            {searchFocused && matches.length > 0 ? (
              <View
                style={[
                  styles.dropdown,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {matches.map((m) => (
                  <Pressable
                    key={m.path}
                    onPress={() => {
                      setQuery('');
                      router.push(m.path as never);
                    }}
                    style={[
                      styles.dropdownItem,
                      pathname === m.path
                        ? { backgroundColor: colors.primarySoft }
                        : undefined,
                    ]}
                  >
                    <Text style={{ color: colors.text, fontSize: 13 }}>
                      {m.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={styles.links}>
          <Pressable
            onPress={() => router.push('/studio' as never)}
            accessibilityRole="button"
            accessibilityLabel="Create Decision"
            style={[styles.createPill, { backgroundColor: colors.primary }]}
          >
            <Plus size={14} color={colors.onPrimary} />
            <Text
              style={[
                styles.linkText,
                {
                  color: colors.onPrimary,
                  fontFamily: typography.fonts.semibold,
                },
              ]}
            >
              Create Decision
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push(
                (authMode === 'authenticated' ? '/sync' : '/auth') as never,
              )
            }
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
                : 'Guest · Sign In'}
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
    paddingHorizontal: spacing[6],
    alignItems: 'center',
    zIndex: 40,
  },
  inner: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[4],
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: layout.minTouchTarget,
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: typography.sizes.lg,
    lineHeight: typography.lineHeights.lg,
  },
  searchWrap: {
    flex: 1,
    maxWidth: 420,
    position: 'relative',
    zIndex: 50,
  },
  searchBox: {
    height: 38,
    borderRadius: radius.input,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 0,
  },
  dropdown: {
    position: 'absolute',
    top: 42,
    left: 0,
    right: 0,
    borderRadius: radius.card,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 100,
  },
  dropdownItem: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  createPill: {
    minHeight: 38,
    paddingHorizontal: spacing[3],
    borderRadius: radius.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  link: {
    minHeight: 38,
    paddingHorizontal: spacing[3],
    borderRadius: radius.input,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
