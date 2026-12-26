import type { RefObject } from 'react';

/**
 * Native no-op scroll progress hook. Always returns final state (1).
 */
export function useScrollProgress(
  _ref: RefObject<unknown>,
  _disabled = false,
): number {
  return 1;
}
