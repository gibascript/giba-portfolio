import { describe, expect, it } from 'vitest';
import { boxesWithin } from './quiet-boxes';
import type { Box } from './quiet-boxes.types';

const line = (top: number, right = 100): Box => ({
  left: 0,
  top,
  right,
  bottom: top + 10,
});

function covers(outer: Box, inner: Box) {
  return (
    outer.left <= inner.left &&
    outer.top <= inner.top &&
    outer.right >= inner.right &&
    outer.bottom >= inner.bottom
  );
}

describe('boxesWithin', () => {
  it('keeps the boxes that fit the limit', () => {
    const boxes = [line(0), line(50)];

    expect(boxesWithin(boxes, 2)).toEqual(boxes);
  });

  it('merges the closest boxes first', () => {
    expect(boxesWithin([line(0), line(200), line(12)], 2)).toEqual([
      line(200),
      { left: 0, top: 0, right: 100, bottom: 22 },
    ]);
  });

  it('still covers every box when there are many more than the limit', () => {
    const boxes = Array.from({ length: 30 }, (_, index) =>
      line(index * 37, 50 + ((index * 53) % 400)),
    );
    const merged = boxesWithin(boxes, 4);

    expect(merged).toHaveLength(4);
    expect(
      boxes.every((box) => merged.some((outer) => covers(outer, box))),
    ).toBe(true);
  });
});
