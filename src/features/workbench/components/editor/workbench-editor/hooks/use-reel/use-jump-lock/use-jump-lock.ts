import { useEffect, useRef } from 'react';
import { scrollSlack } from '@/features/workbench/utils/reel';

/**
 * Whether a jump is on its way (`locked`), how to start watching one (`hold`,
 * which calls `onEnd` once the reel arrives at `top` or stops moving) and how
 * to drop it without that call (`release`).
 */
export type JumpLock = {
  locked: () => boolean;
  hold: (reel: HTMLElement, top: number, onEnd: () => void) => void;
  release: () => void;
};

/** Frames without movement after which a jump counts as over. */
const maxStillFrames = 20;

/**
 * Tracks a smooth scroll until it ends, by watching the scroll position on
 * every animation frame.
 *
 * @remarks
 * No `scrollend` is involved: not every browser has it, and it never fires for
 * a jump of zero distance. A jump always ends, either on arrival or after
 * {@link maxStillFrames} still frames, e.g. when something else stopped it.
 * Counting frames instead of time keeps a slow page from ending it early.
 */
export function useJumpLock(): JumpLock {
  const jump = useRef({ locked: false, frame: 0 });

  const release = () => {
    cancelAnimationFrame(jump.current.frame);
    jump.current.locked = false;
  };

  const hold = (reel: HTMLElement, top: number, onEnd: () => void) => {
    let last = reel.scrollTop;
    let stillFrames = 0;

    const watch = () => {
      stillFrames = reel.scrollTop === last ? stillFrames + 1 : 0;
      last = reel.scrollTop;

      if (
        Math.abs(top - last) <= scrollSlack ||
        stillFrames >= maxStillFrames
      ) {
        release();
        onEnd();
      } else {
        jump.current.frame = requestAnimationFrame(watch);
      }
    };

    release();
    jump.current = { locked: true, frame: requestAnimationFrame(watch) };
  };

  useEffect(() => release, []);

  return { locked: () => jump.current.locked, hold, release };
}
