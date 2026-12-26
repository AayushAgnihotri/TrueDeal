import React, { Suspense } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { dsLayout } from '@/src/design-system';
import TrueDecisionInstrumentFallback from '../TrueDecisionInstrument';

const LazyWebInstrument = React.lazy(() => import('../TrueDecisionInstrument'));

interface HeroSectionProps {
  onGetStarted: () => void;
  onExploreGuest: () => void;
}

export function HeroSection({
  onGetStarted,
  onExploreGuest,
}: HeroSectionProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;

  return (
    <View style={[styles.band, isDesktop && styles.bandDesktop]}>
      <View style={[styles.inner, isDesktop && styles.innerDesktop]}>
        <View style={[styles.copyCol, isDesktop && styles.copyColDesktop]}>
          <Text style={styles.eyebrow}>
            TRUEDEAL · DETERMINISTIC DECISION INTELLIGENCE
          </Text>

          {isDesktop ? (
            <Text style={styles.headlineDesktop} accessibilityRole="header">
              Think beyond the{' '}
              <Text style={styles.serifAccent}>price</Text> tag.
            </Text>
          ) : (
            <Text style={styles.headlineMobile} accessibilityRole="header">
              {'Think\nbeyond the\n'}
              <Text style={styles.serifAccent}>price</Text> tag.
            </Text>
          )}

          <Text style={styles.subtitle}>
            Every important decision has a bigger picture. Understand the costs,
            explore the trade-offs and see what happens next.
          </Text>

          <View style={styles.ctaRow}>
            <Pressable
              onPress={onGetStarted}
              accessibilityRole="button"
              style={styles.primaryCta}
            >
              <Text style={styles.primaryText}>Get Started</Text>
              <ArrowRight size={16} color="#020202" />
            </Pressable>
            <Pressable
              onPress={onExploreGuest}
              accessibilityRole="button"
              style={styles.secondaryCta}
            >
              <Text style={styles.secondaryText}>Explore as Guest</Text>
            </Pressable>
          </View>

          <Text style={styles.monoNote}>
            ILLUSTRATIVE INSTRUMENT · GUEST DATA STAYS LOCAL ON THIS DEVICE
          </Text>
        </View>

        <View style={[styles.visualCol, isDesktop && styles.visualColDesktop]}>
          {Platform.OS === 'web' ? (
            <Suspense fallback={<TrueDecisionInstrumentFallback />}>
              <LazyWebInstrument />
            </Suspense>
          ) : (
            <TrueDecisionInstrumentFallback />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingTop: 104,
    paddingBottom: 64,
  },
  bandDesktop: {
    minHeight: 760,
    justifyContent: 'center',
    paddingTop: 112,
    paddingBottom: 80,
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 40,
  },
  innerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 56,
  },
  copyCol: {
    width: '100%',
    gap: 22,
    alignItems: 'flex-start',
  },
  copyColDesktop: {
    flex: 1.05,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  headlineDesktop: {
    color: '#F9F7DB',
    fontSize: 72,
    lineHeight: 74,
    letterSpacing: -2.4,
    fontWeight: '800',
  },
  headlineMobile: {
    color: '#F9F7DB',
    fontSize: 48,
    lineHeight: 50,
    letterSpacing: -1.4,
    fontWeight: '800',
  },
  serifAccent: {
    fontStyle: 'italic',
    fontWeight: '400',
    color: '#F9F7DB',
    ...(Platform.OS === 'web'
      ? { fontFamily: 'Georgia, "Times New Roman", serif' }
      : {}),
  },
  subtitle: {
    color: '#B2BAB5',
    fontSize: 18,
    lineHeight: 28,
    maxWidth: 520,
  },
  ctaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 4,
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E47411',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 4,
  },
  primaryText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryCta: {
    borderWidth: 1,
    borderColor: '#D8D1A8',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 4,
  },
  secondaryText: {
    color: '#F9F7DB',
    fontSize: 15,
    fontWeight: '600',
  },
  monoNote: {
    color: '#7C847F',
    fontSize: 10.5,
    letterSpacing: 1.1,
    fontFamily: 'monospace',
  },
  visualCol: {
    width: '100%',
  },
  visualColDesktop: {
    flex: 1.15,
  },
});
