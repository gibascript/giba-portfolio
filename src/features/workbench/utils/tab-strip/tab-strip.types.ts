/**
 * A tab in its scrolling strip, in pixels: its left edge from the visible
 * left edge of the strip (`start`), its `width` and the strip's `room`.
 */
export type TabPosition = {
  start: number;
  width: number;
  room: number;
};
