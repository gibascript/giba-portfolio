import { useState } from 'react';
import { mediaQueries } from '@/constants/media-queries';
import {
  scrollBy,
  stageProgress,
  tripTo,
  type Stage,
  type StageView,
} from '@/context/workbench/utils/stage-motion';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useStageMove } from './use-stage-move';
import { useStagePaint, type StageFollower } from './use-stage-paint';

/**
 * The hero ↔ workbench transition. `setStageRoot` registers the element that
 * holds both layers, where the progress is painted; `showStage` animates to a
 * stage; `moveStageBy` follows scrolling, by a share of the whole transition,
 * and stays wherever the scrolling stops; `stageTarget` reads where scrolling
 * is heading (0 hero, 1 workbench), `null` during an animation; `followStage`
 * calls a follower with the progress, now and on every frame that moves it,
 * without a React render, until the function it returns is called.
 */
export type StageMotion = StageView & {
  setStageRoot: (element: HTMLElement | null) => void;
  showStage: (stage: Stage) => void;
  moveStageBy: (delta: number) => void;
  stageTarget: () => number | null;
  followStage: (follower: StageFollower) => () => void;
};

/**
 * Moves the page between the hero and the workbench, starting on
 * `initialStage` (the workbench when the URL names a file). Scrolling drives
 * the progress freely, like a page scroll; buttons and shortcuts animate it to
 * a stage. With reduced motion, every move jumps straight to a stage.
 *
 * @remarks
 * An animation takes over from a scroll at any point, from the progress on
 * screen, and so does a scroll against the direction of an animation. Scrolling
 * its way, or asking again for its stage, changes nothing.
 */
export function useStageMotion(initialStage: Stage): StageMotion {
  const reducedMotion = useMediaQuery(mediaQueries.reducedMotion);
  const [stageRoot, setStageRoot] = useState<HTMLElement | null>(null);
  const initialProgress = stageProgress[initialStage];
  const stagePaint = useStagePaint(stageRoot, initialProgress);
  const mover = useStageMove(initialProgress, stagePaint.paint);

  return {
    ...stagePaint.view,
    followStage: stagePaint.follow,
    setStageRoot,
    showStage: (stage) => {
      const target = stageProgress[stage];

      if (reducedMotion) {
        mover.jump(target);
      } else {
        mover.start(tripTo(mover.current(), target));
      }
    },
    moveStageBy: (delta) => {
      if (reducedMotion) {
        mover.jump(delta > 0 ? 1 : 0);
      } else {
        mover.start(scrollBy(mover.current(), delta));
      }
    },
    stageTarget: () => {
      const { target, trip } = mover.current();

      return trip ? null : target;
    },
  };
}
