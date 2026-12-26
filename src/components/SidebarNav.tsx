import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import {
  Activity,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Compass,
  GitCompare,
  History,
  Home,
  Layers,
  Map as MapIcon,
  Plus,
  RefreshCw,
  ScanLine,
  Settings,
} from 'lucide-react-native';
import { dsLayout, dsRadius, dsSpacing, dsTypography } from '@/src/design-system';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useTheme } from '@/src/theme/useTheme';

interface NavGroup {
  label: string;
  items: {
    label: string;
    path: string;
    icon: React.ComponentType<{ size?: number; color?: string }>;
  }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'COMMAND',
    items: [
      { label: 'Command Centre', path: '/app', icon: Home },
      { label: 'Decision Studio', path: '/studio', icon: Layers },
      { label: 'Decision Twin', path: '/twin', icon: Activity },
      { label: 'LifeMap', path: '/lifemap', icon: MapIcon },
      { label: 'Opportunity Radar', path: '/radar', icon: Compass },
    ],
  },
  {
    label: 'INSTRUMENTS',
    items: [
      { label: 'TrueCost', path: '/truecost', icon: Calculator },
      { label: 'BetterDeal', path: '/betterdeal', icon: GitCompare },
      { label: 'Decision Scanner', path: '/discover', icon: ScanLine },
    ],
  },
  {
    label: 'WORKSPACE',
    items: [
      { label: 'History', path: '/history', icon: History },
      { label: 'Sync & Conflicts', path: '/sync', icon: RefreshCw },
      { label: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

export function SidebarNav() {
  const { colors } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const authMode = useAuthStore((s) => s.mode);
  const conflictCount = useSyncStore((s) => s.conflictCount);
  const pendingCount = useSyncStore((s) => s.pendingCount);

  return (
    <View
      style={[
        styles.sidebar,
        {
          width: collapsed
            ? dsLayout.sidebarCollapsedWidth
            : dsLayout.sidebarExpandedWidth,
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        {!collapsed ? (
          <Text style={[dsTypography.eyebrow, { color: colors.textMuted }]}>
            NAVIGATION
          </Text>
        ) : null}
        <Pressable
          onPress={() => setCollapsed((c) => !c)}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={[
            styles.collapseBtn,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          {collapsed ? (
            <ChevronRight size={15} color={colors.text} />
          ) : (
            <ChevronLeft size={15} color={colors.text} />
          )}
        </Pressable>
      </View>

      <Pressable
        onPress={() => router.push('/studio' as never)}
        accessibilityRole="button"
        accessibilityLabel="Start a Decision"
        style={[
          styles.createBtn,
          { backgroundColor: colors.primary },
          collapsed ? styles.createBtnCollapsed : undefined,
        ]}
      >
        <Plus size={16} color={colors.onPrimary} />
        {!collapsed ? (
          <Text
            style={[
              styles.createLabel,
              { color: colors.onPrimary, fontFamily: dsTypography.sectionTitle.fontFamily },
            ]}
          >
            Start a Decision
          </Text>
        ) : null}
      </Pressable>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {NAV_GROUPS.map((group) => (
          <View key={group.label} style={styles.group}>
            {!collapsed ? (
              <Text style={[dsTypography.eyebrow, styles.groupLabel, { color: colors.textMuted }]}>
                {group.label}
              </Text>
            ) : null}
            {group.items.map((item) => {
              const active =
                item.path === '/app'
                  ? pathname === '/app' || pathname === '/app/index'
                  : pathname.startsWith(item.path);
              const IconComp = item.icon;
              const badge =
                item.path === '/sync' && authMode === 'authenticated'
                  ? conflictCount > 0
                    ? `${conflictCount}`
                    : pendingCount > 0
                      ? `${pendingCount}`
                      : null
                  : null;

              return (
                <Pressable
                  key={item.path}
                  onPress={() => router.push(item.path as never)}
                  accessibilityRole="link"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={item.label}
                  style={[
                    styles.navItem,
                    collapsed ? styles.navItemCollapsed : undefined,
                    active
                      ? {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.primary,
                        }
                      : { borderColor: 'transparent' },
                  ]}
                >
                  <IconComp
                    size={17}
                    color={active ? colors.primary : colors.textMuted}
                  />
                  {!collapsed ? (
                    <Text
                      style={[
                        styles.navLabel,
                        {
                          color: active ? colors.primary : colors.text,
                          fontWeight: active ? '600' : '500',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  ) : null}
                  {!collapsed && badge ? (
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor:
                            conflictCount > 0 ? colors.danger : colors.accent,
                        },
                      ]}
                    >
                      <Text style={styles.badgeText}>{badge}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    borderRightWidth: 1,
    paddingHorizontal: dsSpacing[3],
    paddingVertical: dsSpacing[4],
    gap: dsSpacing[3],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  collapseBtn: {
    width: 32,
    height: 32,
    borderRadius: dsRadius.input,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createBtn: {
    minHeight: 42,
    borderRadius: dsRadius.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: dsSpacing[2],
    paddingHorizontal: dsSpacing[3],
  },
  createBtnCollapsed: {
    paddingHorizontal: 0,
  },
  createLabel: {
    fontSize: 13,
  },
  scrollContent: {
    gap: dsSpacing[4],
    paddingBottom: dsSpacing[6],
  },
  group: {
    gap: dsSpacing[1],
  },
  groupLabel: {
    paddingHorizontal: dsSpacing[2],
    marginBottom: 2,
  },
  navItem: {
    minHeight: 40,
    borderRadius: dsRadius.input,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[3],
    paddingHorizontal: dsSpacing[3],
  },
  navItemCollapsed: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  navLabel: {
    fontSize: 13,
    flex: 1,
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 999,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
