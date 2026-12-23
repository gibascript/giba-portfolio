import { useEffectEvent, useLayoutEffect, useState } from 'react';
import { mediaQueries } from '@/constants/media-queries';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useJumpLock } from './use-jump-lock';
import { useProgressLine } from './use-progress-line';
import { useReelEvents } from './use-reel-events';
import { useReelJump } from './use-reel-jump';
import { useReelPlace } from './use-reel-place';

/**
 * The active file; the `visit` count, whose every change scrolls to that file;
 * whether the editor is on screen (`showing`), so that the scroll animates;
 * and `onReachFile`, called when the visitor scrolls into another file.
 */
export type ReelOptions = {
  activeFile: WorkbenchFileId;
  visit: number;
  showing: boolean;
  onReachFile: (id: WorkbenchFileId) => void;
};

/**
 * Refs of the two elements the reel drives: its scroll container and the line
 * that shows the progress, through the `--reel-progress` CSS variable.
 */
export type Reel = {
  setReel: (element: HTMLElement | null) => void;
  setProgressLine: (element: HTMLElement | null) => void;
};

/**
 * Ties the native scroll of the editor to the active file, both ways: opening
 * a file scrolls to its chapter, and scrolling makes active the chapter that
 * crosses the middle of the reel.
 *
 * @remarks
 * The chapters a jump passes over are ignored until it ends, and the visitor
 * taking over the scroll cancels it. A layout change (language, resize, late
 * font) puts the reader back in place. The first scroll, on load, is instant,
 * and so is any with reduced motion.
 */
export function useReel(options: ReelOptions): Reel {
  const { activeFile, visit, showing, onReachFile } = options;
  const reducedMotion = useMediaQuery(mediaQueries.reducedMotion);
  const [reel, setReel] = useState<HTMLElement | null>(null);
  const [setProgressLine, paintProgress] = useProgressLine();
  const jumpLock = useJumpLock();
  const place = useReelPlace(onReachFile);

  const follow = (element: HTMLElement) => {
    if (!jumpLock.locked()) {
      place.follow(element);
    }
    paintProgress(element);
  };
  const jump = useReelJump({ jumpLock, place, onEnd: follow });

  const showActiveFile = useEffectEvent((element: HTMLElement) => {
    const animated = place.file() !== null && showing && !reducedMotion;
    jump.jumpTo(element, activeFile, animated ? 'smooth' : 'instant');
  });

  useLayoutEffect(() => {
    if (reel) {
      showActiveFile(reel);
    }
  }, [reel, visit]);

  useReelEvents({
    reel,
    onScroll: follow,
    onTakeOver: jump.cancelJump,
    onResize: (element) =>
      jumpLock.locked()
        ? jump.jumpTo(element, activeFile, 'smooth')
        : follow(element),
  });

  return { setReel, setProgressLine };
}
