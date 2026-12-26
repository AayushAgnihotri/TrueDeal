/**
 * Shared easing curves, spring timings, and pure math helpers
 * for TrueDeal public marketing scroll-driven motion.
 */

export const MOTION_EASING = {
  springDurationMs: 720,
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  linearToEase: 'cubic-bezier(0.16, 1, 0.3, 1)',
  spring: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
} as const;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/**
 * Maps an element's bounding rect relative to the viewport height into a 0..1
 * scroll progress value. Returns 0 before entering and 1 once scrolled past.
 */
export function mapScrollProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  if (viewportHeight <= 0 || rectHeight <= 0) return 0;
  const scrollableDistance = Math.max(1, rectHeight - viewportHeight);
  return clamp01(-rectTop / scrollableDistance);
}

/**
 * Maps a short section element from entering bottom of viewport to leaving top.
 */
export function mapElementPassProgress(
  rectTop: number,
  rectHeight: number,
  viewportHeight: number,
): number {
  if (viewportHeight <= 0) return 0;
  const total = Math.max(1, viewportHeight + rectHeight);
  return clamp01((viewportHeight - rectTop) / total);
}

/**
 * Clamps pointer coordinates relative to a container into [-maxOffset, maxOffset].
 */
export function clampSpotlight(
  x: number,
  y: number,
  width: number,
  height: number,
): { px: number; py: number; nx: number; ny: number } {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const px = Math.max(0, Math.min(safeW, x));
  const py = Math.max(0, Math.min(safeH, y));
  const nx = (px / safeW) * 2 - 1; // -1..1
  const ny = (py / safeH) * 2 - 1; // -1..1
  return { px, py, nx, ny };
}

/**
 * Returns default reduced-motion preference when OS preference is unknown.
 */
export function resolveReducedMotionDefault(known: boolean | null | undefined): boolean {
  if (typeof known === 'boolean') return known;
  return true;
}
