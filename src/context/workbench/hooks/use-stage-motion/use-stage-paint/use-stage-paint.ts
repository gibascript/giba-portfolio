import { useEffect, useRef, useState } from 'react';
import {
  stageView,
  type StageView,
} from '@/context/workbench/utils/stage-motion';

/** Called with every progress painted, in the same frame. */
export type StageFollower = (progress: number) => void;

/**
 * The {@link StageView} on screen, `paint`, which moves it, and `follow`, which
 * calls a follower with the progress until the function it returns is called.
 */
export type StagePaint = {
  view: StageView;
  paint: (progress: number) => void;
  follow: (follower: StageFollower) => () => void;
};

/**
 * Paints a transition progress on `stageRoot`, starting at `initialProgress`:
 * the value goes to the `--stage-progress` CSS variable (read by the `stage-*`
 * utilities) on every frame, while the React view only updates when a layer
 * shows, hides or becomes the current one. A root or a follower registered
 * later gets the last painted progress.
 */
export function useStagePaint(
  stageRoot: HTMLElement | null,
  initialProgress: number,
): StagePaint {
  const [view, setView] = useState(() => stageView(initialProgress));
  const painted = useRef(initialProgress);
  const followers = useRef(new Set<StageFollower>());

  useEffect(() => {
    stageRoot?.style.setProperty('--stage-progress', String(painted.current));
  }, [stageRoot]);

  const paint = (progress: number) => {
    painted.current = progress;
    stageRoot?.style.setProperty('--stage-progress', String(progress));
    followers.current.forEach((follower) => follower(progress));

    const next = stageView(progress);
    setView((current) =>
      current.stage === next.stage &&
      current.heroVisible === next.heroVisible &&
      current.workbenchVisible === next.workbenchVisible
        ? current
        : next,
    );
  };

  const follow = (follower: StageFollower) => {
    followers.current.add(follower);
    follower(painted.current);

    return () => {
      followers.current.delete(follower);
    };
  };

  return { view, paint, follow };
}
