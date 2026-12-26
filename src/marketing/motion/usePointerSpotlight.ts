import type { RefObject } from 'react';

export interface SpotlightState {
  active: boolean;
  px: number;
  py: number;
  nx: number;
  ny: number;
}

/**
 * Native no-op pointer spotlight hook.
 */
export function usePointerSpotlight(
  _ref: RefObject<unknown>,
  _disabled = false,
): SpotlightState {
  return { active: false, px: 0, py: 0, nx: 0, ny: 0 };
}
