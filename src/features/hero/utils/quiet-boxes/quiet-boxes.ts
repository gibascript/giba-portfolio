import type { Box } from './quiet-boxes.types';

/**
 * The smallest box around all of `boxes`.
 *
 * @example
 * boxAround([
 *   { left: 0, top: 0, right: 10, bottom: 10 },
 *   { left: 5, top: 20, right: 30, bottom: 25 },
 * ]) // { left: 0, top: 0, right: 30, bottom: 25 }
 */
export function boxAround(boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

function area(box: Box) {
  return (box.right - box.left) * (box.bottom - box.top);
}

/** Area that becomes quiet without need when `a` and `b` share one box. */
function mergeCost(a: Box, b: Box) {
  return area(boxAround([a, b])) - area(a) - area(b);
}

function mergeClosest(boxes: Box[]) {
  const pairs = boxes.flatMap((a, index) =>
    boxes.slice(index + 1).map((b) => ({ a, b, cost: mergeCost(a, b) })),
  );
  const closest = pairs.reduce((best, pair) =>
    pair.cost < best.cost ? pair : best,
  );

  return [
    ...boxes.filter((box) => box !== closest.a && box !== closest.b),
    boxAround([closest.a, closest.b]),
  ];
}

/**
 * At most `limit` boxes that still cover all of `boxes`: past the limit, those
 * that waste the least space are merged, so no text ever loses its cover.
 *
 * @param limit - At least 1.
 */
export function boxesWithin(boxes: Box[], limit: number): Box[] {
  return boxes.length <= limit
    ? boxes
    : boxesWithin(mergeClosest(boxes), limit);
}
