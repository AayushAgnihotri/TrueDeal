import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { resolveReducedMotionDefault } from './easing';

/**
 * Native reduced-motion hook.
 * Defaults to `true` (reduced motion) while preference is unknown.
 */
export function useMarketingReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(resolveReducedMotionDefault(undefined));

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((val) => {
        if (mounted) setReduced(resolveReducedMotionDefault(val));
      })
      .catch(() => {
        if (mounted) setReduced(true);
      });

    const sub = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (val) => {
        if (mounted) setReduced(resolveReducedMotionDefault(val));
      },
    );

    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}
