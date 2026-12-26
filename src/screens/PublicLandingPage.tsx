import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Compass,
  GitCompare,
  Layers,
  Map as MapIcon,
  Menu,
  ScanLine,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import {
  dsLayout,
  dsRadius,
  dsSpacing,
  dsTypography,
  InteractiveDecisionInstrument,
  ResponsiveGrid,
} from '@/src/design-system';
import { useAuthStore } from '@/src/store/authStore';

const COST_FACTORS = [
  { num: '01', title: 'Purchase price', desc: 'The sticker price is only day one.' },
  { num: '02', title: 'Running costs', desc: 'Energy, fuel, insurance, and recurring fees compound.' },
  { num: '03', title: 'Time', desc: 'Commutes, maintenance, and setup carry real hourly value.' },
  { num: '04', title: 'Risk', desc: 'Repairs, lock-in, and uncertain outcomes shift the odds.' },
  { num: '05', title: 'Financing', desc: 'Interest rates change the true total paid.' },
  { num: '06', title: 'Opportunity cost', desc: 'Cash tied up upfront cannot work elsewhere.' },
  { num: '07', title: 'Future shifts', desc: 'Income, rent, and life events reshape the winner.' },
];

const SHOWCASES = [
  {
    code: '01 · TRUECOST',
    title: 'TrueCost',
    headline: 'Uncover the lifetime ownership cost.',
    body: 'See purchase price, electricity, fuel, repairs, financing, and resale credit layered into a single monthly and per-use reality.',
    useCase: 'Example: Comparing a flagship laptop vs a budget model over 4 years.',
    route: '/truecost' as const,
    icon: Calculator,
    tone: 'paper' as const,
  },
  {
    code: '02 · BETTERDEAL',
    title: 'BetterDeal',
    headline: 'Find the exact break-even flip point.',
    body: 'Compare two products, subscriptions, job offers, or rent-vs-buy paths side-by-side — and see the exact month or hourly rate where the winner flips.',
    useCase: 'Example: Higher salary with a long commute vs lower pay near home.',
    route: '/betterdeal' as const,
    icon: GitCompare,
    tone: 'ink' as const,
  },
  {
    code: '03 · DECISION STUDIO',
    title: 'Decision Studio',
    headline: 'Weigh multi-dimensional trade-offs.',
    body: 'Score up to five alternatives across financial impact, time, risk, and reversibility with transparent priority weights and scenario bands.',
    useCase: 'Example: Evaluating three career offers with competing compensation and flexibility.',
    route: '/studio' as const,
    icon: Layers,
    tone: 'ink' as const,
  },
  {
    code: '04 · DECISION TWIN',
    title: 'Decision Twin',
    headline: 'Simulate 1 to 10 years forward.',
    body: 'Attach overlapping life events — raises, relocations, tuition, loans — to your personal baseline and inspect monthly cash flow and stress tests.',
    useCase: 'Example: Modeling how a move + vehicle purchase affects savings runway.',
    route: '/twin' as const,
    icon: Activity,
    tone: 'paper' as const,
  },
  {
    code: '05 · LIFEMAP',
    title: 'LifeMap',
    headline: 'See how active decisions collide.',
    body: 'Connect Studio and Twin workspaces on one timeline to spot overlapping commitments, cash-flow pressure, and minimum savings balance.',
    useCase: 'Example: Testing whether delaying a course prevents a mid-year shortfall.',
    route: '/lifemap' as const,
    icon: MapIcon,
    tone: 'paper' as const,
  },
  {
    code: '06 · OPPORTUNITY RADAR',
    title: 'Opportunity Radar',
    headline: 'Track drift when assumptions change.',
    body: 'Monitor manual price observations, target prices, and recurring renewals — and trace which saved decision needs reconsideration.',
    useCase: 'Example: Detecting when a rent hike erodes the advantage of staying put.',
    route: '/radar' as const,
    icon: Compass,
    tone: 'ink' as const,
  },
  {
    code: '07 · DECISION SCANNER',
    title: 'Decision Scanner',
    headline: 'Turn product links into structured comparisons.',
    body: 'Parse product URLs into verified fields with explicit user confirmation — never silently inventing prices or specifications.',
    useCase: 'Example: Extracting appliance details before running a TrueCost model.',
    route: '/discover' as const,
    icon: ScanLine,
    tone: 'paper' as const,
  },
];

const LIFECYCLE = [
  'CREATE',
  'EVALUATE',
  'SIMULATE',
  'CONNECT',
  'MONITOR',
  'REASSESS',
];

export default function PublicLandingPage() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const authMode = useAuthStore((s) => s.mode);
  const continueAsGuest = useAuthStore((s) => s.continueAsGuest);
  const [menuOpen, setMenuOpen] = useState(false);

  const enterAsGuest = () => {
    continueAsGuest();
    router.push('/app' as never);
  };

  const openRouteInApp = (route: string) => {
    if (authMode !== 'authenticated') {
      continueAsGuest();
    }
    router.push(route as never);
  };

  return (
    <View style={styles.page}>
      {/* Sticky Editorial Navigation Header */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => router.push('/' as never)}
            accessibilityRole="link"
            style={styles.brand}
          >
            <View style={styles.logoMark}>
              <Calculator size={16} color="#020202" />
            </View>
            <View>
              <Text style={styles.wordmark}>TrueDeal</Text>
              <Text style={[dsTypography.eyebrow, styles.wordmarkSub]}>
                THE ART OF BETTER DECISIONS
              </Text>
            </View>
          </Pressable>

          {isDesktop ? (
            <View style={styles.navRight}>
              <Pressable onPress={() => router.push('/truecost' as never)}>
                <Text style={styles.navLink}>Product</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/studio' as never)}>
                <Text style={styles.navLink}>Decision Tools</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/app' as never)}>
                <Text style={styles.navLink}>Open App</Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/auth' as never)}
                style={styles.signInBtn}
              >
                <Text style={styles.signInText}>
                  {authMode === 'authenticated' ? 'Dashboard' : 'Sign In'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  router.push(
                    (authMode === 'authenticated'
                      ? '/app'
                      : '/auth?mode=signup') as never,
                  )
                }
                style={styles.getStartedBtn}
              >
                <Text style={styles.getStartedText}>
                  {authMode === 'authenticated' ? 'Go to /app' : 'Get Started'}
                </Text>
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
                <X size={20} color="#F9F7DB" />
              ) : (
                <Menu size={20} color="#F9F7DB" />
              )}
            </Pressable>
          )}
        </View>

        {!isDesktop && menuOpen ? (
          <View style={styles.mobileMenu}>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                enterAsGuest();
              }}
              style={styles.mobileMenuItem}
            >
              <Text style={styles.mobileMenuText}>Explore TrueDeal (Guest)</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push('/auth' as never);
              }}
              style={styles.mobileMenuItem}
            >
              <Text style={styles.mobileMenuText}>Sign In</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                router.push('/auth?mode=signup' as never);
              }}
              style={[styles.getStartedBtn, { alignSelf: 'flex-start' }]}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Full-Impact Dark Ink Hero */}
        <View style={styles.heroBand}>
          <View
            style={[
              styles.heroInner,
              isDesktop && styles.heroInnerDesktop,
            ]}
          >
            <View
              style={[
                styles.heroCopy,
                isDesktop && styles.heroCopyDesktop,
              ]}
            >
              <View style={styles.heroBadge}>
                <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
                  TRUEDEAL · DETERMINISTIC DECISION INTELLIGENCE
                </Text>
              </View>
              <Text
                style={[
                  isDesktop
                    ? styles.heroTitleDesktop
                    : styles.heroTitleMobile,
                  { color: '#F9F7DB' },
                ]}
              >
                Think beyond the price tag.
              </Text>
              <Text style={styles.heroSubtitle}>
                Every important decision has a bigger picture. Understand the
                costs, explore the trade-offs and see what happens next.
              </Text>
              <View style={styles.heroActions}>
                <Pressable
                  onPress={() =>
                    router.push(
                      (authMode === 'authenticated'
                        ? '/app'
                        : '/auth?mode=signup') as never,
                    )
                  }
                  style={styles.primaryCta}
                  accessibilityRole="button"
                >
                  <Text style={styles.primaryCtaText}>
                    Start Making Better Decisions
                  </Text>
                  <ArrowRight size={16} color="#020202" />
                </Pressable>
                <Pressable
                  onPress={enterAsGuest}
                  style={styles.secondaryCta}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryCtaText}>
                    Explore TrueDeal (Guest)
                  </Text>
                </Pressable>
              </View>
              <Text style={styles.heroFootnote}>
                Illustrative demonstration on the right · Guest work stays local
                on this device.
              </Text>
            </View>

            <View
              style={[
                styles.heroMachine,
                isDesktop && styles.heroMachineDesktop,
              ]}
            >
              <InteractiveDecisionInstrument
                onOpenBetterDeal={() => openRouteInApp('/betterdeal/product')}
                onOpenStudio={() => openRouteInApp('/studio')}
              />
            </View>
          </View>
        </View>

        {/* Warm Paper Editorial Explanation Band */}
        <View style={styles.paperBand}>
          <View style={styles.sectionInner}>
            <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
              THE PROBLEM
            </Text>
            <Text style={[styles.sectionTitle, { color: '#020202' }]}>
              Price is only the beginning.
            </Text>
            <Text style={[styles.sectionLead, { color: '#4C544F' }]}>
              Sticker prices hide what actually decides whether a choice pays
              off. TrueDeal models all seven layers deterministically — no
              black-box guesses.
            </Text>

            <ResponsiveGrid columnsDesktop={4} columnsTablet={2}>
              {COST_FACTORS.map((f) => (
                <View key={f.num} style={styles.factorCard}>
                  <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
                    {f.num}
                  </Text>
                  <Text style={styles.factorTitle}>{f.title}</Text>
                  <Text style={styles.factorDesc}>{f.desc}</Text>
                </View>
              ))}
            </ResponsiveGrid>
          </View>
        </View>

        {/* Feature Showcases (All 7 TrueDeal Modules) */}
        <View style={styles.showcaseBand}>
          <View style={styles.sectionInner}>
            <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
              PRODUCT SHOWCASE
            </Text>
            <Text style={[styles.sectionTitle, { color: '#F9F7DB' }]}>
              Seven instruments. One connected decision engine.
            </Text>

            <ResponsiveGrid columnsDesktop={2} columnsTablet={2}>
              {SHOWCASES.map((item) => {
                const IconComp = item.icon;
                const isInk = item.tone === 'ink';
                return (
                  <Pressable
                    key={item.code}
                    onPress={() => openRouteInApp(item.route)}
                    style={[
                      styles.showcaseCard,
                      isInk ? styles.showcaseInk : styles.showcasePaper,
                    ]}
                  >
                    <View style={styles.showcaseTop}>
                      <Text
                        style={[
                          dsTypography.eyebrow,
                          { color: '#E47411' },
                        ]}
                      >
                        {item.code}
                      </Text>
                      <IconComp
                        size={18}
                        color={isInk ? '#F9F7DB' : '#020202'}
                      />
                    </View>
                    <Text
                      style={[
                        styles.showcaseHeadline,
                        { color: isInk ? '#F9F7DB' : '#020202' },
                      ]}
                    >
                      {item.headline}
                    </Text>
                    <Text
                      style={[
                        styles.showcaseBody,
                        { color: isInk ? '#B2BAB5' : '#4C544F' },
                      ]}
                    >
                      {item.body}
                    </Text>
                    <Text
                      style={[
                        styles.showcaseUseCase,
                        { color: isInk ? '#D8D1A8' : '#176B47' },
                      ]}
                    >
                      {item.useCase}
                    </Text>
                    <View style={styles.showcaseLinkRow}>
                      <Text
                        style={{
                          color: isInk ? '#E47411' : '#020202',
                          fontWeight: '700',
                          fontSize: 13,
                        }}
                      >
                        Open {item.title}
                      </Text>
                      <ArrowUpRight
                        size={15}
                        color={isInk ? '#E47411' : '#020202'}
                      />
                    </View>
                  </Pressable>
                );
              })}
            </ResponsiveGrid>
          </View>
        </View>

        {/* How It Works Lifecycle */}
        <View style={styles.paperBand}>
          <View style={styles.sectionInner}>
            <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
              HOW IT WORKS
            </Text>
            <Text style={[styles.sectionTitle, { color: '#020202' }]}>
              One continuous decision lifecycle.
            </Text>
            <View style={styles.lifecycleRow}>
              {LIFECYCLE.map((step, i) => (
                <View key={step} style={styles.lifecycleStep}>
                  <Text style={styles.lifecycleNum}>0{i + 1}</Text>
                  <Text style={styles.lifecycleLabel}>{step}</Text>
                  {i < LIFECYCLE.length - 1 ? (
                    <ArrowRight size={14} color="#E47411" />
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Truthful Trust & Privacy Section */}
        <View style={styles.trustBand}>
          <View style={styles.sectionInner}>
            <View style={styles.trustHeader}>
              <ShieldCheck size={22} color="#E47411" />
              <Text style={[dsTypography.eyebrow, { color: '#E47411' }]}>
                TRUST & DATA MODEL
              </Text>
            </View>
            <Text style={[styles.sectionTitle, { color: '#F9F7DB' }]}>
              Honest storage. Zero hidden surprises.
            </Text>
            <ResponsiveGrid columnsDesktop={4} columnsTablet={2}>
              <View style={styles.trustCard}>
                <Text style={styles.trustCardTitle}>Guest local storage</Text>
                <Text style={styles.trustCardDesc}>
                  Explore every calculator and workspace with data saved only on
                  your device.
                </Text>
              </View>
              <View style={styles.trustCard}>
                <Text style={styles.trustCardTitle}>Optional account</Text>
                <Text style={styles.trustCardDesc}>
                  Create a Supabase-backed account when you want identity and
                  profile settings.
                </Text>
              </View>
              <View style={styles.trustCard}>
                <Text style={styles.trustCardTitle}>Explicit migration</Text>
                <Text style={styles.trustCardDesc}>
                  Local guest records are never uploaded automatically — you
                  preview, back up, and approve in /migrate.
                </Text>
              </View>
              <View style={styles.trustCard}>
                <Text style={styles.trustCardTitle}>Controlled cloud sync</Text>
                <Text style={styles.trustCardDesc}>
                  Bidirectional sync is gated behind user control with conflict
                  resolution — no bank scraping or hidden background polling.
                </Text>
              </View>
            </ResponsiveGrid>
          </View>
        </View>

        {/* Final CTA & Footer */}
        <View style={styles.ctaBand}>
          <View style={styles.sectionInner}>
            <Text style={[styles.ctaTitle, { color: '#020202' }]}>
              Make your next decision with the full picture.
            </Text>
            <View style={styles.heroActions}>
              <Pressable
                onPress={() => router.push('/auth?mode=signup' as never)}
                style={styles.ctaDarkBtn}
              >
                <Text style={styles.ctaDarkBtnText}>Create Your Account</Text>
                <ArrowRight size={16} color="#F9F7DB" />
              </Pressable>
              <Pressable onPress={enterAsGuest} style={styles.ctaOutlineBtn}>
                <Text style={styles.ctaOutlineBtnText}>Explore as Guest</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.footerInner}>
            <Text style={styles.footerCopy}>
              © {new Date().getFullYear()} TrueDeal — Estimates based on user
              inputs. Not financial, tax, or legal advice.
            </Text>
            <View style={styles.footerLinks}>
              <Pressable onPress={() => router.push('/app' as never)}>
                <Text style={styles.footerLink}>App</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/auth' as never)}>
                <Text style={styles.footerLink}>Sign In</Text>
              </Pressable>
              <Pressable onPress={() => router.push('/settings' as never)}>
                <Text style={styles.footerLink}>Privacy & Settings</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#020202',
  },
  header: {
    backgroundColor: '#020202',
    borderBottomWidth: 1,
    borderBottomColor: '#1E221F',
    paddingHorizontal: dsSpacing[6],
    zIndex: 50,
    ...(Platform.OS === 'web'
      ? { position: 'sticky' as never, top: 0 }
      : {}),
  },
  headerInner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: dsSpacing[4],
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[3],
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: dsRadius.input,
    backgroundColor: '#E47411',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    color: '#F9F7DB',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  wordmarkSub: {
    color: '#B2BAB5',
    fontSize: 9,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[5],
  },
  navLink: {
    color: '#D8D1A8',
    fontSize: 14,
    fontWeight: '500',
  },
  signInBtn: {
    paddingHorizontal: dsSpacing[3],
    paddingVertical: 9,
    borderRadius: dsRadius.sharp,
    borderWidth: 1,
    borderColor: '#343A36',
  },
  signInText: {
    color: '#F9F7DB',
    fontSize: 13,
    fontWeight: '600',
  },
  getStartedBtn: {
    paddingHorizontal: dsSpacing[4],
    paddingVertical: 10,
    borderRadius: dsRadius.sharp,
    backgroundColor: '#E47411',
  },
  getStartedText: {
    color: '#020202',
    fontSize: 13,
    fontWeight: '700',
  },
  menuBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileMenu: {
    paddingVertical: dsSpacing[4],
    gap: dsSpacing[3],
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
  },
  mobileMenuItem: {
    paddingVertical: dsSpacing[2],
  },
  mobileMenuText: {
    color: '#F9F7DB',
    fontSize: 16,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroBand: {
    backgroundColor: '#020202',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[10],
  },
  heroInner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: dsSpacing[8],
  },
  heroInnerDesktop: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 580,
  },
  heroCopy: {
    width: '100%',
    gap: dsSpacing[5],
    alignItems: 'flex-start',
  },
  heroCopyDesktop: {
    flex: 1.05,
  },
  heroBadge: {
    paddingHorizontal: dsSpacing[3],
    paddingVertical: 6,
    borderRadius: dsRadius.sharp,
    borderWidth: 1,
    borderColor: '#2E2214',
    backgroundColor: '#1A1208',
  },
  heroTitleDesktop: {
    fontSize: 64,
    lineHeight: 66,
    letterSpacing: -2.2,
    fontWeight: '800',
  },
  heroTitleMobile: {
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
    fontWeight: '800',
  },
  heroSubtitle: {
    color: '#B2BAB5',
    fontSize: 18,
    lineHeight: 27,
    maxWidth: 520,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: dsSpacing[3],
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[2],
    backgroundColor: '#E47411',
    paddingHorizontal: dsSpacing[5],
    paddingVertical: 14,
    borderRadius: dsRadius.sharp,
  },
  primaryCtaText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryCta: {
    borderWidth: 1,
    borderColor: '#D8D1A8',
    paddingHorizontal: dsSpacing[5],
    paddingVertical: 14,
    borderRadius: dsRadius.sharp,
  },
  secondaryCtaText: {
    color: '#F9F7DB',
    fontSize: 15,
    fontWeight: '600',
  },
  heroFootnote: {
    color: '#7E8681',
    fontSize: 12,
  },
  heroMachine: {
    width: '100%',
  },
  heroMachineDesktop: {
    flex: 1.15,
  },
  paperBand: {
    backgroundColor: '#F9F7DB',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[12],
  },
  showcaseBand: {
    backgroundColor: '#0A0B0A',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[12],
  },
  trustBand: {
    backgroundColor: '#020202',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[12],
  },
  ctaBand: {
    backgroundColor: '#E47411',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[12],
  },
  sectionInner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: dsSpacing[5],
  },
  sectionTitle: {
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -1,
    fontWeight: '800',
    maxWidth: 720,
  },
  sectionLead: {
    fontSize: 17,
    lineHeight: 26,
    maxWidth: 660,
  },
  factorCard: {
    borderTopWidth: 1,
    borderTopColor: '#D8D1A8',
    paddingTop: dsSpacing[4],
    gap: dsSpacing[2],
  },
  factorTitle: {
    color: '#020202',
    fontSize: 18,
    fontWeight: '700',
  },
  factorDesc: {
    color: '#4C544F',
    fontSize: 14,
    lineHeight: 20,
  },
  showcaseCard: {
    borderRadius: dsRadius.panel,
    borderWidth: 1,
    padding: dsSpacing[6],
    gap: dsSpacing[3],
    height: '100%',
  },
  showcaseInk: {
    backgroundColor: '#111311',
    borderColor: '#262A27',
  },
  showcasePaper: {
    backgroundColor: '#F9F7DB',
    borderColor: '#D8D1A8',
  },
  showcaseTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  showcaseHeadline: {
    fontSize: 24,
    lineHeight: 29,
    letterSpacing: -0.5,
    fontWeight: '800',
  },
  showcaseBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  showcaseUseCase: {
    fontSize: 13,
    fontWeight: '600',
  },
  showcaseLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: dsSpacing[2],
  },
  lifecycleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: dsSpacing[4],
    paddingTop: dsSpacing[2],
  },
  lifecycleStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[2],
    paddingVertical: dsSpacing[2],
    paddingHorizontal: dsSpacing[3],
    borderWidth: 1,
    borderColor: '#D8D1A8',
    borderRadius: dsRadius.sharp,
    backgroundColor: '#FCFBE9',
  },
  lifecycleNum: {
    color: '#E47411',
    fontSize: 12,
    fontWeight: '800',
  },
  lifecycleLabel: {
    color: '#020202',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  trustHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[2],
  },
  trustCard: {
    backgroundColor: '#0E100E',
    borderWidth: 1,
    borderColor: '#262A27',
    borderRadius: dsRadius.card,
    padding: dsSpacing[5],
    gap: dsSpacing[2],
    height: '100%',
  },
  trustCardTitle: {
    color: '#F9F7DB',
    fontSize: 17,
    fontWeight: '700',
  },
  trustCardDesc: {
    color: '#B2BAB5',
    fontSize: 14,
    lineHeight: 20,
  },
  ctaTitle: {
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
    fontWeight: '800',
    maxWidth: 680,
  },
  ctaDarkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[2],
    backgroundColor: '#020202',
    paddingHorizontal: dsSpacing[5],
    paddingVertical: 14,
    borderRadius: dsRadius.sharp,
  },
  ctaDarkBtnText: {
    color: '#F9F7DB',
    fontSize: 15,
    fontWeight: '700',
  },
  ctaOutlineBtn: {
    borderWidth: 1.5,
    borderColor: '#020202',
    paddingHorizontal: dsSpacing[5],
    paddingVertical: 14,
    borderRadius: dsRadius.sharp,
  },
  ctaOutlineBtnText: {
    color: '#020202',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    backgroundColor: '#020202',
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
    paddingHorizontal: dsSpacing[6],
    paddingVertical: dsSpacing[6],
  },
  footerInner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: dsSpacing[3],
  },
  footerCopy: {
    color: '#8C9490',
    fontSize: 12,
  },
  footerLinks: {
    flexDirection: 'row',
    gap: dsSpacing[4],
  },
  footerLink: {
    color: '#D8D1A8',
    fontSize: 12,
    fontWeight: '600',
  },
});
