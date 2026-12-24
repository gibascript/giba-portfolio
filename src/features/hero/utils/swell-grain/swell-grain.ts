/** Side of a grain in CSS pixels, before it is fitted to the screen. */
const idealGrain = 1.5;

/**
 * Side of a grain, in CSS pixels, that takes whole device pixels on a screen
 * of the given `pixelRatio`, so that every grain is a crisp, equal square.
 *
 * @example
 * grainSize(1) // 2
 * grainSize(2) // 1.5
 */
export function grainSize(pixelRatio: number) {
  return Math.max(1, Math.round(idealGrain * pixelRatio)) / pixelRatio;
}
