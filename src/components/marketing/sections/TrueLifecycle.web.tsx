import React, { useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { dsLayout } from '@/src/design-system';
import {
  MOTION_EASING,
  useInView,
  useMarketingReducedMotion,
  useScrollProgress,
} from '@/src/marketing/motion';
import { LIFECYCLE_STAGES } from './motionData';

const RING_RADIUS = 112;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function TrueLifecycle() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= dsLayout.desktopBreakpoint;
  const reducedMotion = useMarketingReducedMotion();
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(sectionRef);
  const scrollProgress = useScrollProgress(
    sectionRef,
    reducedMotion || !isDesktop || !inView,
  );
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  const effectiveProgress = reducedMotion ? 1 : scrollProgress;
  const scrollIndex = Math.min(
    LIFECYCLE_STAGES.length - 1,
    Math.floor(effectiveProgress * LIFECYCLE_STAGES.length),
  );
  const activeIndex = previewIdx ?? scrollIndex;
  const activeStage = LIFECYCLE_STAGES[activeIndex];

  const dashOffset = CIRCUMFERENCE * (1 - effectiveProgress);
  const ringRotation = reducedMotion ? 0 : -(activeIndex * 60 - 45);
  const markerAngle = ((effectiveProgress * 360 - 90) * Math.PI) / 180;
  const markerX = 140 + RING_RADIUS * Math.cos(markerAngle);
  const markerY = 140 + RING_RADIUS * Math.sin(markerAngle);

  const content = (
    <div style={{ maxWidth: dsLayout.maxContentWidth, width: '100%', margin: '0 auto' }}>
      <Text style={styles.eyebrow}>HOW IT WORKS</Text>
      <Text style={styles.headline}>One continuous decision lifecycle.</Text>

      <div
        style={{
          display: 'flex',
          flexDirection: isDesktop ? 'row' : 'column',
          alignItems: isDesktop ? 'center' : 'flex-start',
          gap: isDesktop ? 72 : 36,
          marginTop: 44,
        }}
      >
        {/* Left Ring */}
        <div
          style={{
            position: 'relative',
            width: 280,
            height: 280,
            flexShrink: 0,
            alignSelf: isDesktop ? 'auto' : 'center',
          }}
        >
          <div
            style={{
              width: 280,
              height: 280,
              transform: `rotate(${ringRotation}deg)`,
              transition: reducedMotion
                ? 'none'
                : `transform ${MOTION_EASING.springDurationMs}ms ${MOTION_EASING.spring}`,
            }}
          >
            <Svg width={280} height={280} viewBox="0 0 280 280">
              <Circle
                cx="140"
                cy="140"
                r={RING_RADIUS}
                fill="none"
                stroke="#D8D1A8"
                strokeWidth="2"
              />
              {/* Main drawn ring */}
              <Circle
                cx="140"
                cy="140"
                r={RING_RADIUS}
                fill="none"
                stroke="#020202"
                strokeWidth="3"
                strokeDasharray={String(CIRCUMFERENCE)}
                strokeDashoffset={String(dashOffset)}
                transform="rotate(-90 140 140)"
              />
              {/* Thicker Signal Orange closing loop REASSESS -> CREATE */}
              <Path
                d="M 43 84 A 112 112 0 0 1 140 28"
                fill="none"
                stroke="#E47411"
                strokeWidth="5"
                strokeLinecap="round"
                opacity={activeIndex === 5 || reducedMotion ? 1 : 0.35}
              />
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const a = ((idx * 60 - 90) * Math.PI) / 180;
                const cx = 140 + RING_RADIUS * Math.cos(a);
                const cy = 140 + RING_RADIUS * Math.sin(a);
                const lit = idx <= activeIndex || reducedMotion;
                return (
                  <Circle
                    key={stage.id}
                    cx={cx}
                    cy={cy}
                    r={idx === activeIndex ? 10 : 6}
                    fill={
                      idx === activeIndex
                        ? '#E47411'
                        : lit
                          ? '#020202'
                          : '#D8D1A8'
                    }
                  />
                );
              })}
              {/* Travelling orange marker */}
              {!reducedMotion ? (
                <Circle cx={markerX} cy={markerY} r="4.5" fill="#E47411" />
              ) : null}
            </Svg>
          </div>

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <span style={{ fontFamily: 'monospace', fontSize: 12, fontWeight: 700, color: '#E47411' }}>
              0{activeIndex + 1} / 06
            </span>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#020202', letterSpacing: 1 }}>
              {activeStage.id}
            </span>
          </div>
        </div>

        {/* Right Active Stage Display + Ordered List */}
        <div style={{ flex: 1, minWidth: 280, width: '100%' }}>
          <div style={{ marginBottom: 28 }}>
            <div style={{ fontSize: 46, lineHeight: '50px', fontWeight: 800, letterSpacing: -1.4, color: '#020202' }}>
              {activeStage.id}
            </div>
            <div style={{ fontSize: 18, lineHeight: '26px', color: '#4C544F', marginTop: 8, maxWidth: 500 }}>
              {activeStage.desc}
            </div>
          </div>

          <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {LIFECYCLE_STAGES.map((stage, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <li
                  key={stage.id}
                  aria-current={isCurrent ? 'step' : undefined}
                  style={{
                    borderTop: `1px solid ${isCurrent ? '#E47411' : '#D8D1A8'}`,
                  }}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setPreviewIdx(idx)}
                    onMouseLeave={() => setPreviewIdx(null)}
                    onFocus={() => setPreviewIdx(idx)}
                    onBlur={() => setPreviewIdx(null)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 16,
                      padding: '13px 0',
                      background: 'transparent',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      outlineColor: '#E47411',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: 12,
                        fontWeight: 700,
                        color: isCurrent ? '#E47411' : '#8C8768',
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        letterSpacing: 1,
                        color: isCurrent ? '#020202' : '#6F6C56',
                        minWidth: 96,
                      }}
                    >
                      {stage.id}
                    </span>
                    <span style={{ fontSize: 13.5, color: '#4C544F', flex: 1 }}>
                      {stage.desc}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );

  if (!isDesktop || reducedMotion) {
    return <View style={styles.staticBand}>{content}</View>;
  }

  return (
    <div
      ref={sectionRef}
      style={{
        height: '240vh',
        backgroundColor: '#F9F7DB',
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
        {content}
      </div>
    </div>
  );
}

const styles = StyleSheet.create({
  staticBand: {
    backgroundColor: '#F9F7DB',
    paddingHorizontal: 24,
    paddingVertical: 84,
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
    color: '#020202',
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.1,
    fontWeight: '800',
  },
});
