import { useEffect, useEffectEvent, type RefObject } from 'react';
import { mediaQueries } from '@/constants/media-queries';
import { useDocumentVisible } from '@/hooks/use-document-visible';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useSandClock } from '@/hooks/use-sand-clock';
import { useFront } from './use-front';

/**
 * The stage `root`; whether both layers are on screen (`midway`); and
 * `followStage`, which calls a follower with the current progress and with
 * every change of it, until the function it returns is called.
 */
export type DissolveOptions = {
  root: HTMLElement;
  midway: boolean;
  followStage: (follower: (progress: number) => void) => () => void;
};

/**
 * Draws a front of sand inside `host` as the stage moves, in the same frame,
 * and lets it twinkle where it stops.
 *
 * @remarks
 * The canvas opens after the first paint of the hero, ready for the first
 * scroll; a page that starts on the workbench only opens it when it first
 * leaves for the hero. Reduced motion, where the stage jumps, needs none.
 */
export function useDissolve(
  host: RefObject<HTMLElement | null>,
  { root, midway, followStage }: DissolveOptions,
) {
  const reducedMotion = useMediaQuery(mediaQueries.reducedMotion);
  const documentVisible = useDocumentVisible();
  const front = useFront(host, root);

  const show = useEffectEvent(front.show);
  const prepare = useEffectEvent(front.prepare);
  const close = useEffectEvent(front.close);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    const unfollow = followStage((progress) => show(progress));
    const cancel = prepare();

    return () => {
      unfollow();
      cancel?.();
      close();
    };
  }, [reducedMotion, followStage]);

  useSandClock(front.twinkle, front.live && midway && documentVisible);
}
