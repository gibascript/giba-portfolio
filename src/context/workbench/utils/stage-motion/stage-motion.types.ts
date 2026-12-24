/** The two screens of the page: the hero, and the workbench below it. */
export type Stage = 'hero' | 'workbench';

/**
 * What the page shows at a transition progress: the current `stage` (the one
 * past the middle) and which layers are still visible.
 */
export type StageView = {
  stage: Stage;
  heroVisible: boolean;
  workbenchVisible: boolean;
};

/**
 * A transition on its way: where it is (`progress`), where it is heading
 * (`target`) and when it last moved (`movedAt`, in milliseconds; `null` before
 * its first frame).
 *
 * @remarks
 * `trip` is there while it animates to a stage by itself, with where that
 * started and how long ago; without it, the progress follows the scroll.
 */
export type StageMove = {
  progress: number;
  target: number;
  movedAt: number | null;
  trip: { from: number; elapsed: number } | null;
};
