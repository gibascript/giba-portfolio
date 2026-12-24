import { useEffect, useEffectEvent, useRef } from 'react';
import { startMoment, tickClock } from '@/utils/sand-clock';

/**
 * Calls `onTick` with the next moment of the sand, in seconds, 20 times per
 * second while `running`. Stopped, it schedules nothing; running again, it goes
 * on from where it was.
 */
export function useSandClock(
  onTick: (moment: number) => void,
  running: boolean,
) {
  const moment = useRef(startMoment);
  const ticked = useEffectEvent(onTick);

  useEffect(() => {
    if (!running) {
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
        ticked(next.moment);
      }
    };
    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [running]);
}
