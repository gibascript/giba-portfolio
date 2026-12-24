import { useEffect, useRef, type RefObject } from 'react';
import { startMoment, tickClock } from '@/features/hero/utils/swell-clock';

/** What the clock drives: anything that draws a moment, in seconds. */
type Drawable = {
  draw: (moment: number) => void;
};

/**
 * Draws the next moment of `painter` at the pace of the swell while `moving`.
 * Stopped, it schedules nothing; moving again, it goes on from where it was.
 */
export function useSwellClock(
  painter: RefObject<Drawable | null>,
  moving: boolean,
) {
  const moment = useRef(startMoment);

  useEffect(() => {
    if (!moving) {
      return;
    }

    let clock = { moment: moment.current, drawnAt: performance.now() };
    let frame = 0;
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const next = tickClock(clock, now);

      if (next !== clock) {
        clock = next;
        moment.current = next.moment;
        painter.current?.draw(next.moment);
      }
    };
    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [painter, moving]);
}
