import { describe, expect, it } from 'vitest';
import { tabScrollDelta } from './tab-strip';

describe('tabScrollDelta', () => {
  it('stays put when the tab is fully in view', () => {
    expect(tabScrollDelta({ start: 100, width: 120, room: 390 })).toBe(0);
  });

  it('scrolls to a tab cut or hidden on either side, past its edge', () => {
    const hiddenRight = { start: 500, width: 120, room: 390 };
    const cutLeft = { start: -30, width: 120, room: 390 };

    const right = tabScrollDelta(hiddenRight);
    expect(hiddenRight.start - right + hiddenRight.width).toBeLessThan(390);
    expect(cutLeft.start - tabScrollDelta(cutLeft)).toBeGreaterThan(0);
  });
});
