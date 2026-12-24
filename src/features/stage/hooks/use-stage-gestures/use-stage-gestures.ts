import { useEffect, useEffectEvent } from 'react';
import { shouldMoveStage } from '@/features/stage/utils/stage-gestures';

/**
 * The stage `root` to listen on, where the transition is heading
 * (`stageTarget`, `null` while it animates by itself) and how to move it
 * (`moveStageBy`, in transition share).
 */
export type StageGesturesOptions = {
  root: HTMLElement | null;
  stageTarget: () => number | null;
  moveStageBy: (delta: number) => void;
};

/** Pixels per wheel "line", for wheels that scroll by lines (Firefox). */
const lineHeight = 30;

/**
 * Turns wheel and touch scrolling over the stage into the hero ↔ workbench
 * transition, whenever `shouldMoveStage` says the content has no room left.
 * One stage height of scrolling is the whole transition, so the workbench
 * moves with the wheel or the finger as page content would, and stops where
 * the scrolling stops. The listeners are not passive, so a scroll that drives
 * the transition does not also scroll the page.
 */
export function useStageGestures({
  root,
  stageTarget,
  moveStageBy,
}: StageGesturesOptions) {
  const drive = useEffectEvent(
    (stageRoot: HTMLElement, delta: number, event: Event) => {
      const scroll = {
        target: stageTarget(),
        delta,
        from: event.target,
        root: stageRoot,
      };

      if (!shouldMoveStage(scroll)) {
        return;
      }

      if (event.cancelable) {
        event.preventDefault();
      }
      moveStageBy(delta / stageRoot.clientHeight);
    },
  );

  // Only `root` may bring the listeners back: a render amid a swipe must not
  // lose where the finger was.
  useEffect(() => {
    if (!root) {
      return;
    }

    const listeners = new AbortController();
    const onScroll: OnScroll = (delta, event) => drive(root, delta, event);
    listenToWheel(root, listeners.signal, onScroll);
    listenToTouch(root, listeners.signal, onScroll);

    return () => listeners.abort();
  }, [root]);
}

type OnScroll = (delta: number, event: Event) => void;

function listenToWheel(
  root: HTMLElement,
  signal: AbortSignal,
  onScroll: OnScroll,
) {
  root.addEventListener(
    'wheel',
    (event) => {
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE;
      onScroll(lines ? event.deltaY * lineHeight : event.deltaY, event);
    },
    { passive: false, signal },
  );
}

function listenToTouch(
  root: HTMLElement,
  signal: AbortSignal,
  onScroll: OnScroll,
) {
  let touchY = 0;

  root.addEventListener(
    'touchstart',
    (event) => {
      touchY = event.touches[0].clientY;
    },
    { passive: true, signal },
  );
  root.addEventListener(
    'touchmove',
    (event) => {
      const y = event.touches[0].clientY;
      onScroll(touchY - y, event);
      touchY = y;
    },
    { passive: false, signal },
  );
}
