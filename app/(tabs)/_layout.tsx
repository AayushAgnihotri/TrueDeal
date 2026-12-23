import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Tabs } from 'expo-router';
import { History, Home, Settings } from 'lucide-react-native';
import { TopNav } from '@/src/components';
import { en } from '@/src/i18n/en';
import { layout } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const isWide = width >= layout.tabletBreakpoint;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {isWide ? <TopNav /> : null}
      <Tabs
        screenOptions={{
          headerShown: !isWide,
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: isWide
            ? { display: 'none' }
            : {
                backgroundColor: colors.surface,
                borderTopColor: colors.border,
                height: 62,
                paddingBottom: 8,
                paddingTop: 4,
              },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: en.nav.home,
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="history"
          options={{
            title: en.nav.history,
            tabBarIcon: ({ color, size }) => (
              <History size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: en.nav.settings,
            tabBarIcon: ({ color, size }) => (
              <Settings size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}
