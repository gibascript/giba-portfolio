import { isMidway } from '@/context/workbench/utils/stage-motion';
import {
  dissolveClips,
  dissolveFront,
} from '@/features/stage/utils/dissolve-front';

/**
 * Dresses the stage `root` for a transition progress. With the sand `live`, the
 * `data-dissolve` mark switches the layers from the slide to the dissolve, and
 * `--dissolve-behind` and `--dissolve-ahead` clip them at the line under it.
 */
export function styleStage(root: HTMLElement, progress: number, live: boolean) {
  const dissolving = live && isMidway(progress);
  root.toggleAttribute('data-dissolve', dissolving);

  if (dissolving) {
    const clips = dissolveClips(dissolveFront(progress));
    root.style.setProperty('--dissolve-behind', clips.behind);
    root.style.setProperty('--dissolve-ahead', clips.ahead);
  }
}
