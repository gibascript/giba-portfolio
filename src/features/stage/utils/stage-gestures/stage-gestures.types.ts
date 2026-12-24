/**
 * A scroll over the stage: where the transition is heading (`target`, 0 hero
 * to 1 workbench, `null` while it animates by itself), the scrolled `delta` in
 * pixels (positive scrolls down), the element under the pointer (`from`) and
 * the stage `root`.
 */
export type StageScroll = {
  target: number | null;
  delta: number;
  from: EventTarget | null;
  root: HTMLElement;
};
