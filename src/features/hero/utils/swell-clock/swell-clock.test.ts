import { describe, expect, it } from 'vitest';
import { tickClock } from './swell-clock';

describe('tickClock', () => {
  it('waits until the next frame is due', () => {
    const clock = { moment: 12, drawnAt: 1000 };

    expect(tickClock(clock, 1049)).toBe(clock);
  });

  it('keeps 20 frames per second on a 60 Hz screen', () => {
    let clock = { moment: 0, drawnAt: 0 };
    for (let frame = 1; frame <= 600; frame += 1) {
      clock = tickClock(clock, (frame * 1000) / 60);
    }

    expect(clock.moment).toBeCloseTo(10, 0);
  });

  it('drops the time lost in a long gap', () => {
    const next = tickClock({ moment: 12, drawnAt: 0 }, 60_000);

    expect(next).toEqual({ moment: 12.05, drawnAt: 60_000 });
  });
});
