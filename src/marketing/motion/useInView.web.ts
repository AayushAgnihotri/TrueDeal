import { RefObject, useEffect, useState } from 'react';

/**
 * Tracks whether an element is intersecting the viewport so offscreen visuals pause.
 */
export function useInView(
  ref: RefObject<HTMLElement | null>,
  rootMargin = '120px',
): boolean {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return inView;
}
