import type { ReelChapter, ReelPlace, ReelScroll } from './reel.types';

/** Slack, in pixels, for scroll positions rounded by the browser. */
export const scrollSlack = 1;

/**
 * Share of the reel already scrolled, from 0 to 1; 0 when nothing scrolls.
 *
 * @example
 * reelProgress({ scrollTop: 300, scrollHeight: 1000, clientHeight: 400 }) // 0.5
 */
export function reelProgress(scroll: ReelScroll) {
  const room = scroll.scrollHeight - scroll.clientHeight;

  return room > 0 ? Math.min(1, Math.max(0, scroll.scrollTop / room)) : 0;
}

/**
 * The chapter crossing `line`, a distance from the top of the visible area;
 * `null` when none does.
 *
 * @example
 * chapterAt([{ file: 'about', start: -100, height: 500 }], 200)?.file // 'about'
 * chapterAt([{ file: 'about', start: -100, height: 500 }], 400) // null
 */
export function chapterAt(chapters: readonly ReelChapter[], line: number) {
  return (
    chapters.find(
      ({ start, height }) => start <= line && line < start + height,
    ) ?? null
  );
}

/**
 * The reader's place while `chapter` crosses the active `line`.
 *
 * @example
 * placeIn({ file: 'stack', start: -100, height: 1000 }, 400)
 * // { file: 'stack', start: -100, share: 0.5 }
 */
export function placeIn(chapter: ReelChapter, line: number): ReelPlace {
  return {
    file: chapter.file,
    start: chapter.start,
    share: (line - chapter.start) / chapter.height,
  };
}

/**
 * Where a chapter must start for the reader to keep `place` after the layout
 * changed (another language, a resize, a late font), when it is now `height`
 * tall and the active line sits at `line`.
 *
 * @remarks
 * A chapter whose first line was on screen keeps it at the same spot; one
 * already being read keeps the same share above the line. Either way it still
 * crosses the line, so the active file does not change.
 *
 * @example
 * placeStart({ file: 'stack', start: 0, share: 0.4 }, 2000, 400) // 0
 * placeStart({ file: 'stack', start: -100, share: 0.5 }, 2000, 400) // -600
 */
export function placeStart(place: ReelPlace, height: number, line: number) {
  if (place.start > -scrollSlack) {
    return Math.min(place.start, line - scrollSlack);
  }

  const read = place.share * height;

  return line - Math.min(Math.max(read, scrollSlack), height - scrollSlack);
}
