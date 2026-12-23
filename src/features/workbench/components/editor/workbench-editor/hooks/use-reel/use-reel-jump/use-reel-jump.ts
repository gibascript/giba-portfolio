import type { WorkbenchFileId } from '@/constants/workbench-files';
import type { JumpLock } from '@/features/workbench/components/editor/workbench-editor/hooks/use-reel/use-jump-lock';
import type { ReelPlaceTracker } from '@/features/workbench/components/editor/workbench-editor/hooks/use-reel/use-reel-place';

/**
 * The lock to hold during a jump, the reader's place to move with it, and
 * `onEnd`, called when the jump arrives, stops or is cancelled.
 */
export type ReelJumpOptions = {
  jumpLock: JumpLock;
  place: ReelPlaceTracker;
  onEnd: (reel: HTMLElement) => void;
};

/**
 * `jumpTo` scrolls to the start of a file, taking over from a jump still on
 * its way; `cancelJump` stops one where it is.
 */
export type ReelJump = {
  jumpTo: (
    reel: HTMLElement,
    file: WorkbenchFileId,
    behavior: ScrollBehavior,
  ) => void;
  cancelJump: (reel: HTMLElement) => void;
};

/** Programmatic scrolls of the reel, with the lock held while they animate. */
export function useReelJump({
  jumpLock,
  place,
  onEnd,
}: ReelJumpOptions): ReelJump {
  return {
    jumpTo: (reel, file, behavior) => {
      const top = place.enter(reel, file);
      reel.scrollTo({ top, behavior });

      if (behavior === 'smooth') {
        jumpLock.hold(reel, top, () => onEnd(reel));
      } else {
        jumpLock.release();
        onEnd(reel);
      }
    },
    cancelJump: (reel) => {
      if (jumpLock.locked()) {
        jumpLock.release();
        // Firefox ignores a scroll to the current position, and would go on.
        reel.scrollTo({ top: reel.scrollTop + 1, behavior: 'instant' });
        onEnd(reel);
      }
    },
  };
}
