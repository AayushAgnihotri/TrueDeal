import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  useRouter,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft } from 'lucide-react-native';
import { useEffect } from 'react';
import { AppState, Platform, Pressable, Text } from 'react-native';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useSyncStore } from '@/src/services/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useHistoryStore } from '@/src/store/historyStore';
import { useLifeMapStore } from '@/src/store/lifeMapStore';
import { usePersonalContextStore } from '@/src/store/personalContextStore';
import { useRadarStore } from '@/src/store/radarStore';
import { useSettingsStore } from '@/src/store/settingsStore';
import { useStudioStore } from '@/src/store/studioStore';
import { useTwinStore } from '@/src/store/twinStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';
import { useTheme } from '@/src/theme/useTheme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = {
  anchor: '(tabs)',
};

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateSettings = useSettingsStore((s) => s.hydrate);
  const hydrateHistory = useHistoryStore((s) => s.hydrate);
  const hydrateStudio = useStudioStore((s) => s.hydrate);
  const hydrateTwin = useTwinStore((s) => s.hydrate);
  const hydrateLifeMap = useLifeMapStore((s) => s.hydrate);
  const hydrateRadar = useRadarStore((s) => s.hydrate);
  const hydrateContext = usePersonalContextStore((s) => s.hydrate);
  const authUserId = useAuthStore((s) => s.user?.id ?? null);
  const onAccountChanged = useSyncStore((s) => s.onAccountChanged);
  const syncNow = useSyncStore((s) => s.syncNow);
  const setOnline = useSyncStore((s) => s.setOnline);
  const persistedTheme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    void onAccountChanged(authUserId);
  }, [authUserId, onAccountChanged]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncNow();
      }
    });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const handleOnline = () => setOnline(true);
      const handleOffline = () => setOnline(false);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        sub.remove();
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
    return () => {
      sub.remove();
    };
  }, [syncNow, setOnline]);

  useEffect(() => {
    void hydrateAuth();
    void hydrateSettings();
    void hydrateHistory();
    void hydrateStudio();
    void hydrateTwin();
    void hydrateLifeMap();
    void hydrateRadar();
    void hydrateContext();
  }, [
    hydrateAuth,
    hydrateSettings,
    hydrateHistory,
    hydrateStudio,
    hydrateTwin,
    hydrateLifeMap,
    hydrateRadar,
    hydrateContext,
  ]);

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [loaded, error]);

  if (!loaded && !error && Platform.OS !== 'web') {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider initialMode={persistedTheme}>
        <RootLayoutNav />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function RootLayoutNav() {
  const { colors, isDark, setMode } = useTheme();
  const router = useRouter();
  const storeTheme = useSettingsStore((s) => s.theme);
  const hydrated = useSettingsStore((s) => s.hydrated);

  useEffect(() => {
    if (hydrated) {
      setMode(storeTheme);
    }
  }, [hydrated, storeTheme, setMode]);

  const navTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.bg,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };

  return (
    <NavigationThemeProvider value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerLeft: () => (
            <Pressable
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/app' as never);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel="Back to previous screen or home"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 8,
                paddingVertical: 6,
              }}
            >
              <ArrowLeft size={18} color={colors.text} />
              <Text style={{ color: colors.text, fontSize: 14, fontWeight: '500' }}>
                Back
              </Text>
            </Pressable>
          ),
        }}
      >
        <Stack.Screen name="(marketing)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ title: 'Account & Sign In' }} />
        <Stack.Screen name="migrate" options={{ title: 'Migrate Local Data' }} />
        <Stack.Screen name="sync" options={{ title: 'Sync & Conflicts' }} />
        <Stack.Screen name="discover" options={{ title: 'Decision Scanner' }} />
        <Stack.Screen name="studio/index" options={{ title: 'Decision Studio' }} />
        <Stack.Screen name="studio/[id]" options={{ title: 'Decision Workspace' }} />
        <Stack.Screen name="twin/index" options={{ title: 'Decision Twin' }} />
        <Stack.Screen name="twin/[id]" options={{ title: 'Future Simulator' }} />
        <Stack.Screen name="lifemap/index" options={{ title: 'LifeMap' }} />
        <Stack.Screen name="lifemap/[id]" options={{ title: 'LifeMap Portfolio' }} />
        <Stack.Screen name="radar/index" options={{ title: 'Opportunity Radar' }} />
        <Stack.Screen name="plus" options={{ title: 'TrueDeal Plus' }} />
        <Stack.Screen name="truecost/index" options={{ title: 'TrueCost' }} />
        <Stack.Screen
          name="truecost/[template]"
          options={{ title: 'TrueCost Calculator' }}
        />
        <Stack.Screen name="betterdeal/index" options={{ title: 'BetterDeal' }} />
        <Stack.Screen
          name="betterdeal/[template]"
          options={{ title: 'BetterDeal Comparison' }}
        />
        <Stack.Screen name="result/[id]" options={{ title: 'Result' }} />
        <Stack.Screen
          name="dev/gallery"
          options={{ title: 'Component Gallery' }}
        />
      </Stack>
    </NavigationThemeProvider>
  );
}
