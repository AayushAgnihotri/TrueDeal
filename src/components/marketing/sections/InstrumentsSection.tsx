import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';

interface InstrumentsSectionProps {
  onOpenRoute: (route: string) => void;
}

export function InstrumentsSection({ onOpenRoute }: InstrumentsSectionProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const [flipProduct, setFlipProduct] = useState<'A' | 'B'>('A');
  const [twinYear, setTwinYear] = useState<1 | 3 | 5 | 10>(3);

  return (
    <View nativeID="instruments" style={styles.band}>
      <View style={styles.inner}>
        <Text style={styles.eyebrow}>EXPLORE THE INSTRUMENTS</Text>
        <Text style={styles.headline}>
          Seven asymmetric tools. One honest picture.
        </Text>

        {/* Row 1: TrueCost (wide) + BetterDeal (flip) */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          <Pressable
            onPress={() => onOpenRoute('/truecost')}
            style={[styles.block, isDesktop && { flex: 1.35 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>01 · TRUECOST</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>
              Dial in lifetime ownership, beyond day-one price.
            </Text>
            <Svg width={120} height={80} viewBox="0 0 120 80">
              <Path
                d="M 16 68 A 44 44 0 1 1 104 68"
                fill="none"
                stroke="#262A27"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <Path
                d="M 16 68 A 44 44 0 0 1 82 28"
                fill="none"
                stroke="#E47411"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <Line x1="60" y1="60" x2="80" y2="30" stroke="#F9F7DB" strokeWidth="2.5" />
              <Circle cx="60" cy="60" r="4.5" fill="#E47411" />
            </Svg>
            <Text style={styles.monoExample}>
              EXAMPLE: FLAGSHIP LAPTOP VS BUDGET MODEL OVER 4 YEARS
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setFlipProduct((p) => (p === 'A' ? 'B' : 'A'))}
            style={[styles.block, isDesktop && { flex: 1 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>02 · BETTERDEAL</Text>
              <Pressable onPress={() => onOpenRoute('/betterdeal')}>
                <Text style={styles.link}>Open TrueDeal →</Text>
              </Pressable>
            </View>
            <Text style={styles.title}>
              {flipProduct === 'A'
                ? 'Lower sticker, steeper running cost.'
                : 'Higher upfront, lower monthly drag.'}
            </Text>
            <Text style={styles.flipHint}>
              Tap block to flip comparison ({flipProduct === 'A' ? 'Viewing A' : 'Viewing B'})
            </Text>
            <Text style={styles.monoExample}>
              EXAMPLE: HIGHER SALARY + COMMUTE VS LOWER PAY NEAR HOME
            </Text>
          </Pressable>
        </View>

        {/* Row 2: Decision Studio (stacked bars) + Decision Twin (1/3/5/10y) */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          <Pressable
            onPress={() => onOpenRoute('/studio')}
            style={[styles.block, isDesktop && { flex: 1 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>03 · DECISION STUDIO</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>
              Weighted trade-offs across up to five alternatives.
            </Text>
            <View style={styles.bars}>
              <View style={[styles.barFill, { width: '82%', backgroundColor: '#2E8B67' }]} />
              <View style={[styles.barFill, { width: '64%', backgroundColor: '#E47411' }]} />
              <View style={[styles.barFill, { width: '48%', backgroundColor: '#D8D1A8' }]} />
            </View>
            <Text style={styles.monoExample}>
              EXAMPLE: THREE JOB OFFERS WEIGHTED BY PAY, TIME & RISK
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenRoute('/twin')}
            style={[styles.block, isDesktop && { flex: 1.35 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>04 · DECISION TWIN</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>
              Project {twinYear}-year cash flow with overlapping life events.
            </Text>
            <View style={styles.yearRow}>
              {([1, 3, 5, 10] as const).map((y) => (
                <Pressable
                  key={y}
                  onPress={() => setTwinYear(y)}
                  style={[
                    styles.yearChip,
                    twinYear === y ? styles.yearChipActive : undefined,
                  ]}
                >
                  <Text
                    style={{
                      color: twinYear === y ? '#020202' : '#F9F7DB',
                      fontWeight: '700',
                      fontSize: 12,
                      fontFamily: 'monospace',
                    }}
                  >
                    {y}Y
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.monoExample}>
              EXAMPLE: RELOCATION + VEHICLE LOAN + SAVINGS RUNWAY
            </Text>
          </Pressable>
        </View>

        {/* Row 3: LifeMap + Opportunity Radar + Decision Scanner */}
        <View style={[styles.row, isDesktop && styles.rowDesktop]}>
          <Pressable
            onPress={() => onOpenRoute('/lifemap')}
            style={[styles.block, isDesktop && { flex: 1.2 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>05 · LIFEMAP</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>Spot colliding commitments early.</Text>
            <Svg width="100%" height={42} viewBox="0 0 240 42">
              <Rect x="10" y="8" width="130" height="8" rx="4" fill="#2E8B67" />
              <Rect x="88" y="24" width="120" height="8" rx="4" fill="#E47411" />
              <Rect x="88" y="6" width="52" height="28" fill="#E47411" fillOpacity="0.16" />
            </Svg>
            <Text style={styles.monoExample}>
              EXAMPLE: DELAYING A COURSE TO PROTECT MID-YEAR CASH FLOW
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenRoute('/radar')}
            style={[styles.block, isDesktop && { flex: 0.9 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>06 · RADAR</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>Watch assumption drift.</Text>
            <Svg width={72} height={72} viewBox="0 0 72 72">
              <Circle cx="36" cy="36" r="30" fill="none" stroke="#262A27" strokeWidth="1.5" />
              <Circle cx="36" cy="36" r="18" fill="none" stroke="#262A27" strokeWidth="1.5" />
              <Line x1="36" y1="36" x2="60" y2="20" stroke="#E47411" strokeWidth="2" />
              <Circle cx="50" cy="26" r="3.5" fill="#E47411" />
              <Circle cx="24" cy="48" r="2.8" fill="#2E8B67" />
            </Svg>
            <Text style={styles.monoExample}>
              EXAMPLE: RENT HIKE ERODING STAY-PUT SAVINGS
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onOpenRoute('/discover')}
            style={[styles.block, isDesktop && { flex: 0.9 }]}
          >
            <View style={styles.blockTop}>
              <Text style={styles.tag}>07 · SCANNER</Text>
              <Text style={styles.link}>Open TrueDeal →</Text>
            </View>
            <Text style={styles.title}>Scan product links cleanly.</Text>
            <View style={styles.scanLines}>
              <View style={[styles.scanBar, { width: '90%' }]} />
              <View style={[styles.scanBar, { width: '70%', backgroundColor: '#E47411' }]} />
              <View style={[styles.scanBar, { width: '82%' }]} />
            </View>
            <Text style={styles.monoExample}>
              EXAMPLE: VERIFIED FIELDS BEFORE RUNNING TRUECOST
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 88,
    borderTopWidth: 1,
    borderTopColor: '#1A1E1B',
  },
  inner: {
    maxWidth: dsLayout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    gap: 36,
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
  },
  headline: {
    color: '#F9F7DB',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
    maxWidth: 680,
  },
  row: {
    gap: 24,
  },
  rowDesktop: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  block: {
    borderTopWidth: 1,
    borderTopColor: '#2A2F2C',
    paddingTop: 22,
    paddingBottom: 14,
    gap: 14,
    justifyContent: 'space-between',
  },
  blockTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  tag: {
    color: '#E47411',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
  },
  link: {
    color: '#F9F7DB',
    fontSize: 12.5,
    fontWeight: '600',
  },
  title: {
    color: '#F9F7DB',
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    fontWeight: '700',
  },
  flipHint: {
    color: '#2E8B67',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  bars: {
    gap: 8,
    paddingVertical: 4,
  },
  barFill: {
    height: 8,
    borderRadius: 2,
  },
  yearRow: {
    flexDirection: 'row',
    gap: 8,
  },
  yearChip: {
    borderWidth: 1,
    borderColor: '#353C39',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  yearChipActive: {
    backgroundColor: '#E47411',
    borderColor: '#E47411',
  },
  scanLines: {
    gap: 7,
    paddingVertical: 8,
  },
  scanBar: {
    height: 5,
    borderRadius: 2,
    backgroundColor: '#2A2F2C',
  },
  monoExample: {
    color: '#7F8782',
    fontSize: 10.5,
    letterSpacing: 0.9,
    fontFamily: 'monospace',
  },
});
