import { describe, expect, it } from 'vitest';
import { hexOverBlack } from './swell-tones';

describe('hexOverBlack', () => {
  it('reads an opaque color', () => {
    expect(hexOverBlack('#ff0033')).toEqual([1, 0, 0.2]);
  });

  it('dims a translucent color, as black behind it would', () => {
    expect(hexOverBlack(' #ffffff80')[0]).toBeCloseTo(128 / 255);
  });

  it('reads the short forms a CSS minifier may leave', () => {
    expect(hexOverBlack('#f03')).toEqual(hexOverBlack('#ff0033'));
    expect(hexOverBlack('#f038')).toEqual(hexOverBlack('#ff003388'));
  });
});
