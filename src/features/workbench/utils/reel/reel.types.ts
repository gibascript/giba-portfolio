import type { WorkbenchFileId } from '@/constants/workbench-files';

/**
 * One file stacked in the editor reel, measured in pixels: `start` is its top
 * edge from the top of the visible area, negative once scrolled past.
 */
export type ReelChapter = {
  file: WorkbenchFileId;
  start: number;
  height: number;
};

/**
 * Where the reader is: the active file, where it started on screen (`start`,
 * as in {@link ReelChapter}) and the `share` of it above the active line.
 */
export type ReelPlace = {
  file: WorkbenchFileId;
  start: number;
  share: number;
};

/** Scroll metrics of the reel, named as in the DOM. */
export type ReelScroll = {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
};
