import { RefObject, useEffect, useState } from 'react';
import { clampSpotlight } from './easing';
import type { SpotlightState } from './usePointerSpotlight';

const IDLE: SpotlightState = { active: false, px: 0, py: 0, nx: 0, ny: 0 };

/**
 * Tracks pointer position inside a container, clamped & rAF-throttled.
 * Active only on fine-pointer devices (`matchMedia('(pointer: fine)')`).
 */
export function usePointerSpotlight(
  ref: RefObject<HTMLElement | null>,
  disabled = false,
): SpotlightState {
  const [state, setState] = useState<SpotlightState>(IDLE);

  useEffect(() => {
    if (
      disabled ||
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }

    const el = ref.current;
    if (!el) return;

    let rafId: number | null = null;
    let latestEvent: PointerEvent | null = null;

    const flush = () => {
      rafId = null;
      if (!latestEvent || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const clamped = clampSpotlight(
        latestEvent.clientX - rect.left,
        latestEvent.clientY - rect.top,
        rect.width,
        rect.height,
      );
      setState({ active: true, ...clamped });
    };

    const onMove = (e: PointerEvent) => {
      latestEvent = e;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onLeave = () => {
      latestEvent = null;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      setState(IDLE);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref, disabled]);

  return state;
}
