import React, { useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MarketingHeader } from '@/src/components/marketing/MarketingHeader';
import { ConnectedStorySection } from '@/src/components/marketing/sections/ConnectedStorySection';
import { FinalCtaSection } from '@/src/components/marketing/sections/FinalCtaSection';
import { HeroSection } from '@/src/components/marketing/sections/HeroSection';
import { InstrumentsSection } from '@/src/components/marketing/sections/InstrumentsSection';
import { LifecycleSection } from '@/src/components/marketing/sections/LifecycleSection';
import { MarketingFooter } from '@/src/components/marketing/sections/MarketingFooter';
import { ProblemSection } from '@/src/components/marketing/sections/ProblemSection';
import { TrustSection } from '@/src/components/marketing/sections/TrustSection';
import { useAuthStore } from '@/src/store/authStore';

export default function PublicLandingPage() {
  const router = useRouter();
  const authMode = useAuthStore((s) => s.mode);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const total = Math.max(
      1,
      e.nativeEvent.contentSize.height - e.nativeEvent.layoutMeasurement.height,
    );
    setScrollY(y);
    setScrollProgress(Math.max(0, Math.min(1, y / total)));
  };

  const handleGetStarted = () => {
    router.push(
      (authMode === 'authenticated' ? '/app' : '/auth?mode=signup') as never,
    );
  };

  const handleExploreGuest = () => {
    continueAsGuest();
    router.push('/app' as never);
  };

  const handleOpenRoute = (route: string) => {
    if (authMode !== 'authenticated') {
      continueAsGuest();
    }
    router.push(route as never);
  };

  return (
    <View style={styles.page}>
      <MarketingHeader scrollY={scrollY} scrollProgress={scrollProgress} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
      >
        <HeroSection
          onGetStarted={handleGetStarted}
          onExploreGuest={handleExploreGuest}
        />
        <ProblemSection />
        <InstrumentsSection onOpenRoute={handleOpenRoute} />
        <LifecycleSection />
        <ConnectedStorySection />
        <TrustSection />
        <FinalCtaSection
          onGetStarted={handleGetStarted}
          onExploreGuest={handleExploreGuest}
        />
        <MarketingFooter />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#020202',
  },
  scroll: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
});
