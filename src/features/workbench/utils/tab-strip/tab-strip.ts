import type { TabPosition } from './tab-strip.types';

/** Pixels of the neighbor tab left in view, hinting that the strip scrolls. */
const peek = 24;

/**
 * How far to scroll the strip, sideways, to bring a tab fully into view; 0
 * when it already is.
 *
 * @example
 * tabScrollDelta({ start: 350, width: 100, room: 400 }) // 74
 * tabScrollDelta({ start: 100, width: 100, room: 400 }) // 0
 */
export function tabScrollDelta({ start, width, room }: TabPosition) {
  if (start < peek) {
    return start - peek;
  }

  return Math.max(0, start + width + peek - room);
}
