/** Milliseconds between two frames: 20 per second, enough for a twinkle. */
const frameInterval = 50;

/** The moment of the swell, in seconds, of its first (or only) frame. */
export const startMoment = 12;

/**
 * Where the swell is: the `moment` on screen, in seconds, and the time it was
 * due, `drawnAt`, in milliseconds.
 */
type SwellClock = {
  moment: number;
  drawnAt: number;
};

/**
 * The clock at `now`: the same object while the next frame is not due, else
 * one frame ahead. Time lost in between (a slow frame, a hidden tab) is
 * dropped, so the swell never jumps.
 *
 * @example
 * tickClock({ moment: 12, drawnAt: 0 }, 60) // { moment: 12.05, drawnAt: 50 }
 */
export function tickClock(clock: SwellClock, now: number): SwellClock {
  const elapsed = now - clock.drawnAt;

  if (elapsed < frameInterval) {
    return clock;
  }

  return {
    moment: clock.moment + frameInterval / 1000,
    drawnAt:
      elapsed < frameInterval * 2 ? clock.drawnAt + frameInterval : now,
  };
}
