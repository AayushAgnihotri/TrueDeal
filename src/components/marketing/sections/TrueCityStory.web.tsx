import React, { useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';
import {
  MOTION_EASING,
  useInView,
  useMarketingReducedMotion,
  useScrollProgress,
} from '@/src/marketing/motion';
import { CITY_BEATS, CITY_CLOSING } from './motionData';

function CityMorphChart({ beat }: { beat: number }) {
  return (
    <Svg width="100%" height={220} viewBox="0 0 380 200">
      <Rect x="0" y="0" width="380" height="200" rx="10" fill="#050706" />
      <Line x1="24" y1="170" x2="356" y2="170" stroke="#1E2421" strokeWidth="1" />

      {/* Beat 0: Decision Studio weighted bars */}
      {beat === 0 ? (
        <>
          <Rect x="32" y="64" width="186" height="24" rx="4" fill="#2E8B67" />
          <Rect x="32" y="108" width="268" height="24" rx="4" fill="#E47411" />
        </>
      ) : null}

      {/* Beat 1: Decision Twin 5-year cumulative cash lines */}
      {beat === 1 ? (
        <>
          <Path
            d="M 28 136 Q 140 130 352 52"
            fill="none"
            stroke="#E47411"
            strokeWidth="3"
          />
          <Path
            d="M 28 118 Q 160 112 352 96"
            fill="none"
            stroke="#2E8B67"
            strokeWidth="2.6"
          />
          {[80, 148, 216, 284, 352].map((x) => (
            <Circle key={x} cx={x} cy="170" r="3.5" fill="#D8D1A8" />
          ))}
        </>
      ) : null}

      {/* Beat 2: LifeMap overlapping commitment bars glowing orange */}
      {beat === 2 ? (
        <>
          <Rect x="36" y="54" width="200" height="20" rx="4" fill="#2E8B67" />
          <Rect x="136" y="92" width="190" height="20" rx="4" fill="#F9F7DB" />
          <Rect x="164" y="130" width="150" height="20" rx="4" fill="#D8D1A8" />
          <Rect
            x="164"
            y="46"
            width="72"
            height="112"
            rx="4"
            fill="#E47411"
            fillOpacity="0.24"
            stroke="#E47411"
            strokeWidth="1.5"
          />
        </>
      ) : null}

      {/* Beat 3: Opportunity Radar assumption tick + drift line */}
      {beat === 3 ? (
        <>
          <Path
            d="M 28 132 L 190 98 L 352 44"
            fill="none"
            stroke="#2E8B67"
            strokeWidth="2.6"
          />
          <Path
            d="M 190 98 L 352 126"
            fill="none"
            stroke="#E47411"
            strokeWidth="3"
            strokeDasharray="6 4"
          />
          <Line x1="190" y1="24" x2="190" y2="170" stroke="#E47411" strokeDasharray="3 4" strokeWidth="1.5" />
          <Circle cx="190" cy="98" r="6.5" fill="#E47411" />
        </>
      ) : null}
    </Svg>
  );
}

export function TrueCityStory() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const reducedMotion = useMarketingReducedMotion();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(sectionRef);
  const scrollProgress = useScrollProgress(
    sectionRef,
    reducedMotion || !isDesktop || !inView,
  );
  const [previewBeat, setPreviewBeat] = useState<number | null>(null);

  const scrollBeat = Math.min(
    CITY_BEATS.length - 1,
    Math.floor((reducedMotion ? 1 : scrollProgress) * CITY_BEATS.length),
  );
  const activeBeat = previewBeat ?? scrollBeat;

  const inner = (
    <div style={{ maxWidth: dsLayout.maxContentWidth, width: '100%', margin: '0 auto' }}>
      <Text style={styles.eyebrow}>CONNECTED DECISIONS · ILLUSTRATIVE</Text>
      <Text style={styles.headline}>
        One move to another city, seen across four beats.
      </Text>

      <div
        style={{
          display: 'flex',
          flexDirection: isDesktop ? 'row' : 'column',
          alignItems: isDesktop ? 'center' : 'stretch',
          gap: isDesktop ? 56 : 28,
          marginTop: 40,
        }}
      >
        {/* Left beats */}
        <div style={{ flex: 1, minWidth: 280 }}>
          {CITY_BEATS.map((beat, idx) => {
            const active = idx === activeBeat || reducedMotion;
            return (
              <div
                key={beat.num}
                onMouseEnter={() => setPreviewBeat(idx)}
                onMouseLeave={() => setPreviewBeat(null)}
                onFocus={() => setPreviewBeat(idx)}
                onBlur={() => setPreviewBeat(null)}
                tabIndex={0}
                style={{
                  borderTop: `1px solid ${idx === activeBeat ? '#E47411' : '#232724'}`,
                  padding: '20px 0',
                  opacity: active ? 1 : 0.45,
                  transition: `opacity 260ms ${MOTION_EASING.easeOut}, border-color 260ms ${MOTION_EASING.easeOut}`,
                  outlineColor: '#E47411',
                }}
              >
                <h3
                  style={{
                    margin: 0,
                    fontFamily: 'monospace',
                    fontSize: 11,
                    letterSpacing: 1.4,
                    color: idx === activeBeat ? '#E47411' : '#7C847F',
                  }}
                >
                  {beat.num} · {beat.heading.toUpperCase()}
                </h3>
                <p
                  style={{
                    margin: '8px 0 0',
                    fontSize: 22,
                    lineHeight: '28px',
                    fontWeight: 700,
                    letterSpacing: -0.4,
                    color: '#F9F7DB',
                  }}
                >
                  {beat.copy}
                </p>
              </div>
            );
          })}
        </div>

        {/* Right single morphing chart */}
        <div style={{ flex: 1.15, minWidth: 280 }}>
          <Text style={styles.chartTag}>
            BEAT {CITY_BEATS[activeBeat].num} · {CITY_BEATS[activeBeat].heading.toUpperCase()} · ILLUSTRATIVE
          </Text>
          <CityMorphChart beat={activeBeat} />
          <Text style={styles.closing}>{CITY_CLOSING}</Text>
        </div>
      </div>
    </div>
  );

  if (!isDesktop || reducedMotion) {
    return <View style={styles.staticBand}>{inner}</View>;
  }

  return (
    <div
      ref={sectionRef}
      style={{
        height: '260vh',
        backgroundColor: '#0A0B0A',
        borderTop: '1px solid #1E221F',
        position: 'relative',
      }}
    >
      <div
        style={{
          position: 'sticky',
          top: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          padding: '88px 24px',
          boxSizing: 'border-box',
        }}
      >
        {inner}
      </div>
    </div>
  );
}

const styles = StyleSheet.create({
  staticBand: {
    backgroundColor: '#0A0B0A',
    paddingHorizontal: 24,
    paddingVertical: 84,
    borderTopWidth: 1,
    borderTopColor: '#1E221F',
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
    marginBottom: 10,
  },
  headline: {
    color: '#F9F7DB',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
    maxWidth: 680,
  },
  chartTag: {
    color: '#E47411',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  closing: {
    color: '#D8D1A8',
    fontSize: 15.5,
    lineHeight: 23,
    marginTop: 18,
  },
});
