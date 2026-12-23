import { useEffect, useState } from 'react';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import { tabScrollDelta } from '@/features/workbench/utils/tab-strip';
import type { Locale } from '@/utils/locale';

/**
 * Keeps the active tab in view when the strip is too narrow for all of them,
 * whenever the file, the language of the names or the strip width changes.
 *
 * @remarks
 * It moves the strip's own scroll, at once. `scrollIntoView` would also scroll
 * the ancestors, and in Chrome cancel the smooth scroll of the editor.
 *
 * @returns The strip `ref`; its active tab is the one with `data-active`.
 */
export function useTabInView(activeFile: WorkbenchFileId, locale: Locale) {
  const [strip, setStrip] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!strip) {
      return;
    }

    // Observing also reports the current size, so the first call is free.
    const observer = new ResizeObserver(() => {
      const tab = strip.querySelector('[data-active]')?.getBoundingClientRect();

      if (tab) {
        strip.scrollLeft += tabScrollDelta({
          start: tab.left - strip.getBoundingClientRect().left,
          width: tab.width,
          room: strip.clientWidth,
        });
      }
    });
    observer.observe(strip);

    return () => observer.disconnect();
  }, [strip, activeFile, locale]);

  return setStrip;
}
