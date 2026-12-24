import { describe, expect, it } from 'vitest';
import { grainSize } from './swell-grain';

describe('grainSize', () => {
  it.each([0.5, 1, 1.25, 1.5, 2, 2.625, 3])(
    'takes whole device pixels at a pixel ratio of %d',
    (pixelRatio) => {
      const devicePixels = grainSize(pixelRatio) * pixelRatio;

      expect(devicePixels).toBeGreaterThanOrEqual(1);
      expect(devicePixels).toBeCloseTo(Math.round(devicePixels));
    },
  );
});
