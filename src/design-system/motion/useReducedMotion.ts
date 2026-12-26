import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export const dsMotion = {
  fastMs: 140,
  normalMs: 240,
  slowMs: 380,
  spring: {
    damping: 18,
    stiffness: 180,
  },
} as const;

/**
 * Respects OS reduced-motion preferences on native and `prefers-reduced-motion` on web.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
    ) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    let mounted = true;
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function'
    ) {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const handler = (e: MediaQueryListEvent) => {
        if (mounted) setReduced(e.matches);
      };
      mq.addEventListener?.('change', handler);
      return () => {
        mounted = false;
        mq.removeEventListener?.('change', handler);
      };
    }

    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        if (mounted) setReduced(val);
      })
      .catch(() => {});

    const sub = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (val) => {
        if (mounted) setReduced(val);
      },
    );

    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}
