import { describe, expect, it } from 'vitest';
import { shoreline, shorelinePoints } from './shoreline';

const text = { left: 64, top: 160, right: 544, bottom: 650 };
const explorer = { left: 1141, top: 300, right: 1330, bottom: 580 };

describe('shoreline', () => {
  it.each([390, 1024, 1440, 1920])(
    'runs below every box at a width of %d',
    (width) => {
      const boxes = [text, explorer].map((box) => ({
        ...box,
        left: (box.left * width) / 1440,
        right: (box.right * width) / 1440,
      }));
      const step = width / (shorelinePoints - 1);

      shoreline(boxes, width).forEach((height, index) => {
        const under = boxes.filter(
          (box) => index * step >= box.left && index * step <= box.right,
        );

        under.forEach((box) => expect(height).toBeGreaterThan(box.bottom));
      });
    },
  );

  it('climbs in the gap between the boxes', () => {
    const heights = shoreline([text, explorer], 1440);
    const middle = Math.round((850 / 1440) * (shorelinePoints - 1));

    expect(heights[middle]).toBeLessThan(400);
  });

  it('bends without corners', () => {
    const heights = shoreline([text, explorer], 1440);
    const step = 1440 / (shorelinePoints - 1);
    const slopes = heights
      .slice(1)
      .map((height, index) => (height - heights[index]) / step);
    const bends = slopes
      .slice(1)
      .map((slope, index) => Math.abs(slope - slopes[index]));

    expect(Math.max(...bends)).toBeLessThan(0.5);
  });
});
