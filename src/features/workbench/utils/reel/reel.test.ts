import { describe, expect, it } from 'vitest';
import { chapterAt, placeIn, placeStart, reelProgress } from './reel';
import type { ReelChapter } from './reel.types';

const chapters: ReelChapter[] = [
  { file: 'about', start: -600, height: 700 },
  { file: 'experience', start: 100, height: 900 },
  { file: 'projects', start: 1000, height: 900 },
];

describe('reelProgress', () => {
  it('goes from 0 at the top to 1 at the end, even when overscrolled', () => {
    const size = { scrollHeight: 1000, clientHeight: 400 };

    expect(reelProgress({ ...size, scrollTop: 0 })).toBe(0);
    expect(reelProgress({ ...size, scrollTop: 150 })).toBe(0.25);
    expect(reelProgress({ ...size, scrollTop: 600 })).toBe(1);
    expect(reelProgress({ ...size, scrollTop: -40 })).toBe(0);
    expect(reelProgress({ ...size, scrollTop: 640 })).toBe(1);
  });

  it('is 0 when everything fits', () => {
    expect(
      reelProgress({ scrollTop: 0, scrollHeight: 400, clientHeight: 400 }),
    ).toBe(0);
  });
});

describe('chapterAt', () => {
  it('finds the chapter crossing the line, a start belonging to its own', () => {
    expect(chapterAt(chapters, 99)?.file).toBe('about');
    expect(chapterAt(chapters, 100)?.file).toBe('experience');
    expect(chapterAt(chapters, 999)?.file).toBe('experience');
  });

  it('finds none past the end, or without a layout', () => {
    expect(chapterAt(chapters, 1900)).toBeNull();
    expect(chapterAt([{ file: 'about', start: 0, height: 0 }], 0)).toBeNull();
  });
});

describe('placeStart', () => {
  it('keeps the first line of a chapter where it was', () => {
    const place = placeIn({ file: 'stack', start: 120, height: 900 }, 400);

    expect(placeStart(place, 1500, 400)).toBe(120);
  });

  it('pulls the first line above the active line of a shorter screen', () => {
    const place = placeIn({ file: 'stack', start: 300, height: 900 }, 400);

    expect(placeStart(place, 900, 200)).toBeLessThan(200);
  });

  it.each([-1, -50, -899.5])(
    'keeps the same share read of a chapter started at %d',
    (start) => {
      const place = placeIn(
        { file: 'stack', start: start - 400, height: 1300 },
        0,
      );
      const next = placeStart(place, 650, 0);

      expect(
        chapterAt([{ file: 'stack', start: next, height: 650 }], 0),
      ).not.toBeNull();
      expect(-next / 650).toBeCloseTo(place.share, 2);
    },
  );
});
