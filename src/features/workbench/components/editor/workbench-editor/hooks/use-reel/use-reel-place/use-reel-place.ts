import { useRef } from 'react';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import {
  chapterAt,
  placeIn,
  placeStart,
  scrollSlack,
  type ReelPlace,
} from '@/features/workbench/utils/reel';
import { measureChapters } from './measure-chapters';

/**
 * The reader's place in the reel.
 *
 * @remarks
 * `file` reads the active file, `null` before the first one is entered.
 * `follow` updates the place from the scroll position. `enter` moves it to the
 * start of a file and returns the scroll position of that start, for the
 * caller to scroll to.
 */
export type ReelPlaceTracker = {
  file: () => WorkbenchFileId | null;
  follow: (reel: HTMLElement) => void;
  enter: (reel: HTMLElement, file: WorkbenchFileId) => number;
};

/**
 * Tracks which chapter crosses the middle of the reel, and how far into it the
 * reader is. `onReachFile` is only called when following the scroll enters
 * another file, never per frame.
 *
 * @remarks
 * When the layout changed since the last look (language, resize, late font),
 * `follow` first scrolls back to the place. The check is there, and not only
 * on a resize event, because a pending scroll event may come before it and
 * would take the shifted content for a move of the reader.
 */
export function useReelPlace(
  onReachFile: (id: WorkbenchFileId) => void,
): ReelPlaceTracker {
  const place = useRef<ReelPlace | null>(null);
  const layout = useRef('');

  // Notes the current layout; answers whether it changed since the last note.
  const noteLayout = (reel: HTMLElement) => {
    const last = layout.current;
    layout.current = `${reel.clientHeight}/${reel.scrollHeight}`;

    return layout.current !== last;
  };

  const follow = (reel: HTMLElement) => {
    if (noteLayout(reel) && place.current) {
      restorePlace(reel, place.current);
    }

    const line = activeLine(reel);
    const chapter = chapterAt(measureChapters(reel), line);
    if (!chapter) {
      return;
    }

    const reached = chapter.file !== place.current?.file;
    place.current = placeIn(chapter, line);
    if (reached) {
      onReachFile(chapter.file);
    }
  };

  const enter = (reel: HTMLElement, file: WorkbenchFileId) => {
    const { start, height } = findChapter(reel, file);
    place.current = placeIn({ file, start: 0, height }, activeLine(reel));
    noteLayout(reel);

    return reel.scrollTop + start;
  };

  return {
    file: () => place.current?.file ?? null,
    follow,
    enter,
  };
}

function restorePlace(reel: HTMLElement, place: ReelPlace) {
  const { start, height } = findChapter(reel, place.file);
  const shift = start - placeStart(place, height, activeLine(reel));

  if (Math.abs(shift) >= scrollSlack) {
    reel.scrollTo({ top: reel.scrollTop + shift, behavior: 'instant' });
  }
}

function activeLine(reel: HTMLElement) {
  return reel.clientHeight / 2;
}

function findChapter(reel: HTMLElement, file: WorkbenchFileId) {
  const chapter = measureChapters(reel).find((item) => item.file === file);

  if (!chapter) {
    throw new Error(`The reel has no chapter for "${file}"`);
  }

  return chapter;
}
