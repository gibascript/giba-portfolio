import { useEffect, useRef } from 'react';
import type { Stage } from '@/context/workbench/utils/stage-motion';

/**
 * Moves focus to the layer of the new `stage` when the switch strands it:
 * focus left in the layer that just turned `inert`, or already dropped to the
 * page body. Focus placed elsewhere (e.g. the status bar) stays put.
 *
 * @remarks
 * The focus goes to the `main` of the layer, when it has one, since that is
 * what the arrow keys should scroll; otherwise to the layer itself. The page
 * counts as coming from the hero, so a URL that opens on the workbench also
 * lands on its `main`.
 *
 * @param stage - The current stage.
 * @param layers - The layer element of each stage.
 */
export function useStageFocus(
  stage: Stage,
  layers: Record<Stage, HTMLElement | null>,
) {
  const previous = useRef<Stage>('hero');
  const layer = layers[stage];
  const leftLayer = layers[stage === 'hero' ? 'workbench' : 'hero'];

  useEffect(() => {
    if (!layer || previous.current === stage) {
      return;
    }
    previous.current = stage;

    const focused = document.activeElement;
    const stranded =
      focused === null ||
      focused === document.body ||
      Boolean(leftLayer?.contains(focused));

    if (stranded) {
      const target = layer.querySelector('main') ?? layer;
      target.focus({ preventScroll: true });
    }
  }, [stage, layer, leftLayer]);
}
