import { describe, expect, it } from 'vitest';
import {
  dissolveClips,
  dissolveFront,
  frontReach,
} from './dissolve-front';

type Point = [number, number];

/** Corners of a `polygon()` of percentages. */
function corners(polygon: string) {
  const numbers = (polygon.match(/-?[\d.]+(?=%)/g) ?? []).map(Number);

  return [0, 2, 4].map((at): Point => [numbers[at], numbers[at + 1]]);
}

/** Whether a point is inside a triangle. */
function contains([a, b, c]: Point[], [x, y]: Point) {
  const side = ([x1, y1]: Point, [x2, y2]: Point) =>
    (x - x2) * (y1 - y2) - (x1 - x2) * (y - y2);
  const sides = [side(a, b), side(b, c), side(c, a)];

  return sides.every((value) => value > 0) || sides.every((value) => value < 0);
}

/** Points of the screen, in percentages, off its very edges. */
const screenPoints = Array.from({ length: 100 }, (_, index): Point => [
  (index % 10) * 9.7 + 5.3,
  Math.floor(index / 10) * 9.9 + 5.1,
]);

function pointsIn(polygon: string) {
  return screenPoints.filter((point) => contains(corners(polygon), point));
}

describe('dissolveFront', () => {
  it('rests off the screen, with its breadth, at both ends', () => {
    expect(dissolveFront(0)).toBeLessThan(-frontReach);
    expect(dissolveFront(1)).toBeGreaterThan(1 + frontReach);
  });

  it('is halfway across in the middle, and never goes back', () => {
    const fronts = Array.from({ length: 21 }, (_, index) =>
      dissolveFront(index / 20),
    );

    expect(fronts[10]).toBeCloseTo(0.5);
    expect(fronts).toEqual(fronts.toSorted((a, b) => a - b));
  });
});

describe('dissolveClips', () => {
  it('leaves the whole screen to the hero at the start', () => {
    const clips = dissolveClips(dissolveFront(0));

    expect(pointsIn(clips.ahead)).toHaveLength(screenPoints.length);
    expect(pointsIn(clips.behind)).toHaveLength(0);
  });

  it('leaves the whole screen to the workbench at the end', () => {
    const clips = dissolveClips(dissolveFront(1));

    expect(pointsIn(clips.ahead)).toHaveLength(0);
    expect(pointsIn(clips.behind)).toHaveLength(screenPoints.length);
  });

  it.each([0.15, 0.3, 0.5, 0.65, 0.85])(
    'gives every point to one layer alone at %d',
    (progress) => {
      const clips = dissolveClips(dissolveFront(progress));
      const shared = [...pointsIn(clips.ahead), ...pointsIn(clips.behind)];

      expect(new Set(shared.map(String)).size).toBe(screenPoints.length);
      expect(shared).toHaveLength(screenPoints.length);
    },
  );
});
