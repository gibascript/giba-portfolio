import { describe, expect, it } from 'vitest';
import {
  followTarget,
  nextMove,
  restAt,
  scrollBy,
  stageView,
  tripProgress,
  tripTo,
} from './stage-motion';
import type { StageMove } from './stage-motion.types';

/** Runs `move` at `frameRate` for `duration` ms; returns it and its landing. */
function run(move: StageMove, frameRate: number, duration = 3000) {
  let current = move;
  let landedAt: number | null = null;

  for (let time = 0; time <= duration; time += 1000 / frameRate) {
    current = nextMove(current, 5000 + time);
    landedAt ??= current.progress === current.target ? time : null;
  }

  return { move: current, landedAt };
}

describe('followTarget', () => {
  it('covers a share of the distance left at 60 Hz, both ways', () => {
    expect(followTarget(0, 1, 1000 / 60)).toBeCloseTo(0.35);
    expect(followTarget(1, 0, 1000 / 60)).toBeCloseTo(0.65);
  });

  it('covers as much in two frames at 120 Hz as in one at 60 Hz', () => {
    const half = followTarget(0, 1, 1000 / 120);

    expect(followTarget(half, 1, 1000 / 120)).toBeCloseTo(0.35);
  });

  it('lands exactly on the target once close enough', () => {
    expect(followTarget(0.999, 1, 1000 / 60)).toBe(1);
    expect(followTarget(0.001, 0, 1000 / 60)).toBe(0);
  });
});

describe('tripProgress', () => {
  it('eases in and out of the whole way in 1.2 seconds', () => {
    expect(tripProgress(0, 1, 0)).toBe(0);
    expect(tripProgress(0, 1, 120)).toBeLessThan(0.05);
    expect(tripProgress(0, 1, 600)).toBeCloseTo(0.5);
    expect(tripProgress(0, 1, 1199)).toBeLessThan(1);
    expect(tripProgress(0, 1, 1200)).toBe(1);
  });

  it('takes proportionally less for a part of the way', () => {
    expect(tripProgress(0.75, 0, 899)).toBeGreaterThan(0);
    expect(tripProgress(0.75, 0, 900)).toBe(0);
  });

  it('is over at once with nowhere to go', () => {
    expect(tripProgress(1, 1, 0)).toBe(1);
  });
});

describe('nextMove', () => {
  it.each([30, 60, 144, 240])(
    'animates to a stage in the same time at %d Hz',
    (frameRate) => {
      const { landedAt } = run(tripTo(restAt(0), 1), frameRate);

      expect(landedAt).toBeGreaterThanOrEqual(1199);
      expect(landedAt).toBeLessThan(1201 + 1000 / frameRate);
    },
  );

  it('lets a scroll against an animation take over from where it is', () => {
    const { move } = run(tripTo(restAt(0), 1), 60, 500);
    const scrolled = nextMove(scrollBy(move, -0.1), 5517);

    expect(move.progress).toBeGreaterThan(0.2);
    expect(scrolled.progress).toBeLessThan(move.progress);
    expect(scrolled.progress).toBeGreaterThan(move.progress - 0.1);
    expect(run(scrolled, 60).move.progress).toBeCloseTo(move.progress - 0.1);
  });

  it('turns an animation back from where it is', () => {
    const { move } = run(tripTo(restAt(0), 1), 60, 500);
    const back = tripTo(move, 0);

    expect(nextMove(back, 5517).progress).toBeCloseTo(move.progress);
    expect(run(back, 60).landedAt).toBeCloseTo(1200 * move.progress, -2);
    expect(run(back, 60).move.progress).toBe(0);
  });
});

describe('tripTo', () => {
  it('leaves an animation already on its way there alone', () => {
    const { move } = run(tripTo(restAt(0), 1), 60, 500);

    expect(tripTo(move, 1)).toBe(move);
  });
});

describe('scrollBy', () => {
  it.each([
    { from: 0, target: 1, delta: 0.3 },
    { from: 1, target: 0, delta: -0.3 },
    { from: 0, target: 1, delta: 0 },
  ])('leaves a trip to $target alone, scrolled by $delta', (scroll) => {
    const { move } = run(tripTo(restAt(scroll.from), scroll.target), 60, 500);

    expect(scrollBy(move, scroll.delta)).toBe(move);
  });

  it('adds up the scrolls still being followed', () => {
    const move = scrollBy(scrollBy(restAt(0), 0.2), 0.2);

    expect(move.target).toBeCloseTo(0.4);
  });

  it('never goes past either end', () => {
    expect(scrollBy(restAt(0), -0.5).target).toBe(0);
    expect(scrollBy(restAt(0.5), 3).target).toBe(1);
  });
});

describe('stageView', () => {
  it('shows only the hero at rest on it', () => {
    expect(stageView(0)).toEqual({
      stage: 'hero',
      heroVisible: true,
      workbenchVisible: false,
    });
  });

  it('shows both layers mid-way, the current one past the middle', () => {
    expect(stageView(0.49).stage).toBe('hero');
    expect(stageView(0.5)).toEqual({
      stage: 'workbench',
      heroVisible: true,
      workbenchVisible: true,
    });
  });

  it('hides the hero once the workbench covers it', () => {
    expect(stageView(1).heroVisible).toBe(false);
  });
});
