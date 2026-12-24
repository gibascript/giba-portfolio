import type { Box } from '@/features/hero/utils/quiet-boxes';

/** Points of the shoreline, evenly spread over the width. */
export const shorelinePoints = 65;

/** Width from which the two columns of the hero fit side by side. */
const sideBySideWidth = 940;

/**
 * Whether the hero shows its text and its explorer side by side, not stacked.
 *
 * @param width - Width of the hero, in pixels.
 */
export function isSideBySide(width: number) {
  return width >= sideBySideWidth;
}

/**
 * How the shoreline leaves the text: the drop below it (`clearance`), the
 * distance over which its corners are rounded (`rounding`) and how fast it
 * climbs beside it (`slope`), gentle while the columns are close together.
 */
function shoreShape(width: number) {
  if (!isSideBySide(width)) {
    return { clearance: 12, rounding: 24, slope: 2.4 };
  }

  const room = Math.min(1, Math.max(0, (width - 980) / 420));

  return { clearance: 28, rounding: 64, slope: 0.5 + 1.2 * room };
}

/** Each value replaced by `pick` of its neighbors up to `reach` away. */
function overNeighbors(
  values: number[],
  reach: number,
  pick: (neighbors: number[]) => number,
) {
  return values.map((_, index) =>
    pick(values.slice(Math.max(0, index - reach), index + reach + 1)),
  );
}

function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * Heights, from the top, of a smooth line that runs below every box and climbs
 * in the gaps between them: the swell stays under it.
 *
 * @remarks
 * Each point takes the lowest height around it and then the mean of the same
 * span. The mean rounds every corner and, being of heights already at or below
 * the boxes, never brings the line back over one.
 *
 * @param boxes - Areas to stay clear of.
 * @param width - Width covered by the {@link shorelinePoints}, in pixels.
 */
export function shoreline(boxes: Box[], width: number) {
  const shape = shoreShape(width);
  const step = width / (shorelinePoints - 1);
  const reach = Math.max(1, Math.ceil(shape.rounding / step));
  const heights = Array.from({ length: shorelinePoints }, (_, index) => {
    const x = index * step;

    return Math.max(
      0,
      ...boxes.map((box) => {
        const gap = Math.max(box.left - x, x - box.right, 0);

        return box.bottom + shape.clearance - gap * shape.slope;
      }),
    );
  });
  const lowest = overNeighbors(heights, reach, (near) => Math.max(...near));

  return overNeighbors(lowest, reach, mean);
}
