import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';
import {
  MOTION_EASING,
  useInView,
  useMarketingReducedMotion,
  usePointerSpotlight,
  useScrollProgress,
} from '@/src/marketing/motion';
import { LEDGER_TOOLS } from './motionData';
import type { TrueExploreLedgerProps } from './TrueExploreLedger';

function LedgerVisual({
  activeIndex,
  progress,
  reducedMotion,
  parallaxX,
  parallaxY,
}: {
  activeIndex: number;
  progress: number;
  reducedMotion: boolean;
  parallaxX: number;
  parallaxY: number;
}) {
  const t = reducedMotion ? 1 : progress;
  const rotY = reducedMotion ? 0 : parallaxX * 3.2;
  const rotX = reducedMotion ? 0 : -parallaxY * 2.8;
  const tx = reducedMotion ? 0 : parallaxX * 6;
  const ty = reducedMotion ? 0 : parallaxY * 5;

  return (
    <div
      style={{
        transform: reducedMotion
          ? 'none'
          : `perspective(900px) translate3d(${tx}px, ${ty}px, 0) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
        transition: `transform ${MOTION_EASING.springDurationMs}ms ${MOTION_EASING.easeOut}`,
      }}
    >
      <Svg width="100%" height={240} viewBox="0 0 360 220">
        <Rect x="0" y="0" width="360" height="220" rx="10" fill="#070908" />
        <Line x1="28" y1="184" x2="332" y2="184" stroke="#1E2421" strokeWidth="1" />

        {/* 01 TrueCost: dial sweep + cost layers */}
        {activeIndex === 0 ? (
          <>
            <Path
              d="M 88 158 A 92 92 0 1 1 272 158"
              fill="none"
              stroke="#1E2421"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <Path
              d="M 88 158 A 92 92 0 1 1 272 158"
              fill="none"
              stroke="#E47411"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="380"
              strokeDashoffset={String(380 * (1 - (0.35 + 0.45 * t)))}
            />
            <Circle cx="180" cy="140" r="6" fill="#F9F7DB" />
          </>
        ) : null}

        {/* 02 BetterDeal: two diverging lines + flip marker */}
        {activeIndex === 1 ? (
          <>
            <Path
              d="M 32 158 L 328 56"
              fill="none"
              stroke="#2E8B67"
              strokeWidth="3.2"
            />
            <Path
              d="M 32 110 L 328 148"
              fill="none"
              stroke="#F9F7DB"
              strokeWidth="2.8"
            />
            <Circle cx="182" cy="108" r="11" fill="#E47411" fillOpacity="0.22" />
            <Circle cx="182" cy="108" r="5.5" fill="#E47411" />
          </>
        ) : null}

        {/* 03 Decision Studio: weighted criteria bars */}
        {activeIndex === 2 ? (
          <>
            <Rect x="36" y="54" width={260 * (0.5 + 0.42 * t)} height="18" rx="4" fill="#2E8B67" />
            <Rect x="36" y="94" width={215 * (0.4 + 0.55 * t)} height="18" rx="4" fill="#E47411" />
            <Rect x="36" y="134" width={165 * (0.45 + 0.45 * t)} height="18" rx="4" fill="#D8D1A8" />
          </>
        ) : null}

        {/* 04 Decision Twin: 1Y/3Y/5Y/10Y markers + cash flow */}
        {activeIndex === 3 ? (
          <>
            <Path
              d="M 32 152 Q 120 138 190 96 T 328 46"
              fill="none"
              stroke="#2E8B67"
              strokeWidth="3"
              strokeDasharray="360"
              strokeDashoffset={String(360 * (1 - (0.35 + 0.65 * t)))}
            />
            {[60, 140, 220, 300].map((cx, i) => (
              <Circle
                key={cx}
                cx={cx}
                cy="184"
                r={i <= Math.round(t * 3) ? 5.5 : 3.5}
                fill={i <= Math.round(t * 3) ? '#E47411' : '#353C39'}
              />
            ))}
          </>
        ) : null}

        {/* 05 LifeMap: colliding commitment bars glowing orange */}
        {activeIndex === 4 ? (
          <>
            <Rect x="42" y="72" width="176" height="22" rx="4" fill="#2E8B67" />
            <Rect x="148" y="116" width="170" height="22" rx="4" fill="#F9F7DB" />
            <Rect x="148" y="64" width="70" height="82" rx="4" fill="#E47411" fillOpacity="0.28" stroke="#E47411" strokeWidth="1.5" />
          </>
        ) : null}

        {/* 06 Opportunity Radar: sweep + bent drift line */}
        {activeIndex === 5 ? (
          <>
            <Circle cx="180" cy="110" r="76" fill="none" stroke="#1E2421" strokeWidth="1.5" />
            <Circle cx="180" cy="110" r="46" fill="none" stroke="#1E2421" strokeWidth="1.5" />
            <Path d="M 32 138 L 180 112 L 328 60" fill="none" stroke="#2E8B67" strokeWidth="2.8" />
            <Line x1="180" y1="110" x2="244" y2="62" stroke="#E47411" strokeWidth="2.2" />
            <Circle cx="180" cy="112" r="6" fill="#E47411" />
          </>
        ) : null}

        {/* 07 Decision Scanner: document scan checks */}
        {activeIndex === 6 ? (
          <>
            <Rect x="84" y="34" width="192" height="148" rx="8" fill="#0F1311" stroke="#2A302C" strokeWidth="1.5" />
            {[64, 96, 128, 156].map((y, idx) => (
              <React.Fragment key={y}>
                <Rect
                  x="108"
                  y={y}
                  width={idx % 2 === 0 ? 116 : 92}
                  height="8"
                  rx="2"
                  fill={idx <= Math.round(t * 3) ? '#2E8B67' : '#262B28'}
                />
                <Circle
                  cx="248"
                  cy={y + 4}
                  r="5"
                  fill={idx <= Math.round(t * 3) ? '#E47411' : '#262B28'}
                />
              </React.Fragment>
            ))}
          </>
        ) : null}
      </Svg>
    </div>
  );
}

export function TrueExploreLedger({ onOpenRoute }: TrueExploreLedgerProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const reducedMotion = useMarketingReducedMotion();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const leftColRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(sectionRef);
  const scrollProgress = useScrollProgress(
    sectionRef,
    reducedMotion || !isDesktop || !inView,
  );
  const spotlight = usePointerSpotlight(
    leftColRef,
    reducedMotion || !isDesktop,
  );
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const scrollIndex = Math.min(
    LEDGER_TOOLS.length - 1,
    Math.floor(scrollProgress * LEDGER_TOOLS.length),
  );
  const activeIndex = previewIdx ?? scrollIndex;
  const activeTool = LEDGER_TOOLS[activeIndex];

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPreviewIdx(Math.min(LEDGER_TOOLS.length - 1, idx + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPreviewIdx(Math.max(0, idx - 1));
    }
  };

  return (
    <View nativeID="instruments" style={styles.band}>
      <div ref={sectionRef} style={{ maxWidth: dsLayout.maxContentWidth, width: '100%', margin: '0 auto' }}>
        <Text style={styles.eyebrow}>EXPLORE THE INSTRUMENTS · ILLUSTRATIVE</Text>
        <Text style={styles.headline}>
          Seven asymmetric tools. One honest picture.
        </Text>

        {isDesktop ? (
          <div style={{ display: 'flex', gap: 48, alignItems: 'flex-start', marginTop: 40 }}>
            <div
              ref={leftColRef}
              onPointerLeave={() => setPreviewIdx(null)}
              style={{
                flex: 1.2,
                position: 'relative',
                backgroundImage:
                  spotlight.active && !reducedMotion
                    ? `radial-gradient(320px circle at ${spotlight.px}px ${spotlight.py}px, rgba(228,116,17,0.09), transparent 70%)`
                    : 'none',
              }}
            >
              {LEDGER_TOOLS.map((tool, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <a
                    key={tool.num}
                    href={tool.route}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenRoute(tool.route);
                    }}
                    onMouseEnter={() => setPreviewIdx(idx)}
                    onFocus={() => setPreviewIdx(idx)}
                    onBlur={() => setPreviewIdx(null)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 16,
                      padding: '22px 8px',
                      borderTop: `1px solid ${isActive ? '#E47411' : '#232724'}`,
                      textDecoration: 'none',
                      color: isActive ? '#F9F7DB' : '#7E8681',
                      transition: `color 240ms ${MOTION_EASING.easeOut}, border-color 240ms ${MOTION_EASING.easeOut}`,
                      outlineColor: '#E47411',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 18 }}>
                      <span
                        style={{
                          fontFamily: 'monospace',
                          fontSize: 13,
                          fontWeight: 700,
                          color: isActive ? '#E47411' : '#5B635E',
                        }}
                      >
                        {tool.num}
                      </span>
                      <span
                        style={{
                          fontSize: 38,
                          lineHeight: '42px',
                          fontWeight: 800,
                          letterSpacing: -1.1,
                        }}
                      >
                        {tool.name}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: isActive ? '#E47411' : '#5B635E',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Open TrueDeal →
                    </span>
                  </a>
                );
              })}
            </div>

            <div
              style={{
                flex: 1,
                position: 'sticky',
                top: 108,
                paddingTop: 12,
              }}
            >
              <Text style={styles.stageTag}>
                {activeTool.num} · {activeTool.name.toUpperCase()} · ILLUSTRATIVE
              </Text>
              <LedgerVisual
                activeIndex={activeIndex}
                progress={reducedMotion ? 1 : (scrollProgress * LEDGER_TOOLS.length) % 1 || 1}
                reducedMotion={reducedMotion}
                parallaxX={spotlight.nx}
                parallaxY={spotlight.ny}
              />
              <Text style={styles.stageSummary}>{activeTool.summary}</Text>
              <Text style={styles.stageExample}>{activeTool.example}</Text>
            </div>
          </div>
        ) : (
          <View style={styles.mobileList}>
            {LEDGER_TOOLS.map((tool, idx) => (
              <Pressable
                key={tool.num}
                onPress={() => onOpenRoute(tool.route)}
                style={styles.mobileRow}
              >
                <View style={styles.mobileTop}>
                  <Text style={styles.mobileNum}>{tool.num}</Text>
                  <Text style={styles.mobileLink}>Open TrueDeal →</Text>
                </View>
                <Text style={styles.mobileName}>{tool.name}</Text>
                <LedgerVisual
                  activeIndex={idx}
                  progress={1}
                  reducedMotion
                  parallaxX={0}
                  parallaxY={0}
                />
                <Text style={styles.stageSummary}>{tool.summary}</Text>
                <Text style={styles.stageExample}>{tool.example}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </div>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    backgroundColor: '#020202',
    paddingHorizontal: 24,
    paddingVertical: 92,
    borderTopWidth: 1,
    borderTopColor: '#1A1E1B',
  },
  eyebrow: {
    color: '#E47411',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.8,
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  headline: {
    color: '#F9F7DB',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
    maxWidth: 680,
  },
  stageTag: {
    color: '#E47411',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    fontFamily: 'monospace',
    marginBottom: 14,
  },
  stageSummary: {
    color: '#D8D1A8',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
  },
  stageExample: {
    color: '#7C847F',
    fontSize: 11,
    fontFamily: 'monospace',
    marginTop: 8,
  },
  mobileList: {
    marginTop: 28,
  },
  mobileRow: {
    borderTopWidth: 1,
    borderTopColor: '#232724',
    paddingVertical: 22,
    gap: 10,
  },
  mobileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mobileNum: {
    color: '#E47411',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  mobileLink: {
    color: '#F9F7DB',
    fontSize: 12.5,
    fontWeight: '600',
  },
  mobileName: {
    color: '#F9F7DB',
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
});
