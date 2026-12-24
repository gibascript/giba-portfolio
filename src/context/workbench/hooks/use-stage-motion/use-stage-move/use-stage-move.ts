import { useEffect, useRef } from 'react';
import {
  nextMove,
  restAt,
  type StageMove,
} from '@/context/workbench/utils/stage-motion';

/**
 * `current` reads the {@link StageMove}; `start` replaces it and runs the new
 * one, frame by frame, until it lands; `jump` lands on a progress at once.
 */
export type StageMover = {
  current: () => StageMove;
  start: (next: StageMove) => void;
  jump: (progress: number) => void;
};

/** Runs the transition from `initialProgress`, painting every frame of it. */
export function useStageMove(
  initialProgress: number,
  paint: (progress: number) => void,
): StageMover {
  const frame = useRef(0);
  const move = useRef(restAt(initialProgress));

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const land = (progress: number) => {
    frame.current = 0;
    move.current = restAt(progress);
  };

  const step = (now: number) => {
    const next = nextMove(move.current, now);
    move.current = next;
    frame.current = requestAnimationFrame(step);

    if (next.progress === next.target) {
      cancelAnimationFrame(frame.current);
      land(next.target);
    }
    paint(next.progress);
  };

  return {
    current: () => move.current,
    start: (next) => {
      move.current = next;
      frame.current ||= requestAnimationFrame(step);
    },
    jump: (progress) => {
      cancelAnimationFrame(frame.current);
      land(progress);
      paint(progress);
    },
  };
}
