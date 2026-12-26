import { useEffect, useState } from 'react';
import { resolveReducedMotionDefault } from './easing';

/**
 * Web reduced-motion hook.
 * Defaults to `true` when `window.matchMedia` is unavailable.
 */
export function useMarketingReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return resolveReducedMotionDefault(undefined);
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setReduced(resolveReducedMotionDefault(event.matches));
    };
    mq.addEventListener?.('change', onChange);
    return () => {
      mq.removeEventListener?.('change', onChange);
    };
  }, []);

  return reduced;
}
