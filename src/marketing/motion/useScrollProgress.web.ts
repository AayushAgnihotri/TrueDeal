import { RefObject, useEffect, useState } from 'react';
import { mapScrollProgress } from './easing';

type ScrollSubscriber = () => void;

const subscribers = new Set<ScrollSubscriber>();
let listenerAttached = false;
let rafId: number | null = null;

function flushSubscribers() {
  rafId = null;
  subscribers.forEach((cb) => cb());
}

function onWindowScroll() {
  if (rafId !== null) return;
  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    rafId = window.requestAnimationFrame(flushSubscribers);
  } else {
    flushSubscribers();
  }
}

function subscribe(cb: ScrollSubscriber): () => void {
  subscribers.add(cb);
  if (typeof window !== 'undefined' && !listenerAttached) {
    window.addEventListener('scroll', onWindowScroll, { passive: true });
    window.addEventListener('resize', onWindowScroll, { passive: true });
    listenerAttached = true;
  }
  return () => {
    subscribers.delete(cb);
    if (subscribers.size === 0 && listenerAttached && typeof window !== 'undefined') {
      window.removeEventListener('scroll', onWindowScroll);
      window.removeEventListener('resize', onWindowScroll);
      listenerAttached = false;
    }
  };
}

/**
 * Web scroll progress hook sharing a single passive, rAF-throttled scroll listener.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  disabled = false,
): number {
  const [progress, setProgress] = useState<number>(disabled ? 1 : 0);

  useEffect(() => {
    if (disabled || typeof window === 'undefined') {
      return;
    }

    const update = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setProgress(mapScrollProgress(rect.top, rect.height, window.innerHeight));
    };

    const initRaf = window.requestAnimationFrame(update);
    const unsub = subscribe(update);
    return () => {
      window.cancelAnimationFrame(initRaf);
      unsub();
    };
  }, [ref, disabled]);

  return disabled ? 1 : progress;
}
