import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Menu, X } from 'lucide-react-native';
import { dsLayout } from '@/src/design-system';
import { TrueDealLogo } from './TrueDealLogo';

interface MarketingHeaderProps {
  scrollY: number;
  scrollProgress: number; // 0..1
  onNavigateSection?: (sectionId: string) => void;
}

const NAV_LINKS = [
  { label: 'Product', id: 'problem' },
  { label: 'Decision Tools', id: 'instruments' },
  { label: 'About', id: 'trust' },
];

export function MarketingHeader({
  scrollY,
  scrollProgress,
  onNavigateSection,
}: MarketingHeaderProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const [menuOpen, setMenuOpen] = useState(false);

  const scrolled = scrollY > 40;
  const progressPct = `${Math.max(0, Math.min(100, Math.round(scrollProgress * 100)))}%`;

  const handleSectionPress = (id: string) => {
    setMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(id);
    } else if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <View
        style={[
          styles.header,
          scrolled ? styles.headerScrolled : styles.headerTop,
        ]}
      >
        <View style={styles.inner}>
          <Pressable
            onPress={() => router.push('/' as never)}
            accessibilityRole="link"
            accessibilityLabel="TrueDeal home"
          >
            <TrueDealLogo />
          </Pressable>

          {isDesktop ? (
            <View style={styles.linksRow}>
              {NAV_LINKS.map((link) => (
                <Pressable
                  key={link.id}
                  onPress={() => handleSectionPress(link.id)}
                  accessibilityRole="link"
                >
                  <Text style={styles.navLink}>{link.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          {isDesktop ? (
            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => router.push('/auth' as never)}
                accessibilityRole="button"
                style={styles.signInBtn}
              >
                <Text style={styles.signInText}>Sign In</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/auth?mode=signup' as never)}
                accessibilityRole="button"
                style={styles.getStartedBtn}
              >
                <Text style={styles.getStartedText}>Get Started</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => setMenuOpen((o) => !o)}
              accessibilityRole="button"
              accessibilityLabel="Toggle navigation menu"
              style={styles.menuBtn}
            >
              {menuOpen ? (
                <X size={22} color="#F9F7DB" />
              ) : (
                <Menu size={22} color="#F9F7DB" />
              )}
            </Pressable>
          )}
        </View>

        {/* Scroll progress hairline */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: progressPct as `${number}%` },
            ]}
          />
        </View>
      </View>

      {/* Full-screen mobile overlay menu */}
      {!isDesktop && menuOpen ? (
        <View style={styles.overlay}>
          <View style={styles.overlayTop}>
            <TrueDealLogo />
            <Pressable
              onPress={() => setMenuOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close navigation menu"
              style={styles.menuBtn}
            >
              <X size={24} color="#F9F7DB" />
            </Pressable>
          </View>

          <View style={styles.overlayLinks}>
            {NAV_LINKS.map((link, idx) => (
              <Pressable
                key={link.id}
                onPress={() => handleSectionPress(link.id)}
                style={styles.overlayItem}
              >
                <Text style={styles.overlayIdx}>0{idx + 1}</Text>
                <Text style={styles.overlayLabel}>{link.label}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.overlayActions}>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push('/auth?mode=signup' as never);
              }}
              style={styles.overlayPrimaryBtn}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push('/auth' as never);
              }}
              style={styles.overlaySecondaryBtn}
            >
              <Text style={styles.signInText}>Sign In</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    width: '100%',
    zIndex: 100,
    ...(Platform.OS === 'web'
      ? {
          position: 'fixed' as never,
          top: 0,
          left: 0,
          right: 0,
          transition: 'background-color 220ms ease, backdrop-filter 220ms ease',
        }
      : {}),
  },
  headerTop: {
    backgroundColor: 'rgba(2,2,2,0.0)',
  },
  headerScrolled: {
    backgroundColor: 'rgba(2,2,2,0.84)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(216,209,168,0.12)',
    ...(Platform.OS === 'web'
      ? { backdropFilter: 'blur(14px)' as never }
      : {}),
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    minHeight: 72,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 20,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 32,
  },
  navLink: {
    color: '#D8D1A8',
    fontSize: 14,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  signInBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  signInText: {
    color: '#F9F7DB',
    fontSize: 14,
    fontWeight: '600',
  },
  getStartedBtn: {
    backgroundColor: '#E47411',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 4,
  },
  getStartedText: {
    color: '#020202',
    fontSize: 14,
    fontWeight: '700',
  },
  menuBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 2,
    width: '100%',
    backgroundColor: 'transparent',
  },
  progressFill: {
    height: 2,
    backgroundColor: '#E47411',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 20,
    justifyContent: 'space-between',
    zIndex: 200,
    ...(Platform.OS === 'web'
      ? { position: 'fixed' as never }
      : {}),
  },
  overlayTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overlayLinks: {
    gap: 20,
  },
  overlayItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E221F',
    paddingBottom: 14,
  },
  overlayIdx: {
    color: '#E47411',
    fontSize: 13,
    fontFamily: 'monospace',
    fontWeight: '700',
  },
  overlayLabel: {
    color: '#F9F7DB',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  overlayActions: {
    gap: 12,
  },
  overlayPrimaryBtn: {
    backgroundColor: '#E47411',
    minHeight: 50,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlaySecondaryBtn: {
    borderWidth: 1,
    borderColor: '#353C39',
    minHeight: 50,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
