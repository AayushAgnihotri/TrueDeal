import type { RefObject } from 'react';

/**
 * Native no-op IntersectionObserver hook.
 */
export function useInView(_ref: RefObject<unknown>): boolean {
  return true;
}
