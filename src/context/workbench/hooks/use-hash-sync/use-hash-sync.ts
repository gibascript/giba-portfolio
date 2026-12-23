import { useEffect, useRef } from 'react';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import { fileFromHash, screenHash } from '@/context/workbench/utils/file-hash';
import type { Stage } from '@/context/workbench/utils/stage-motion';

/**
 * The stage the page rests on (`null` while a transition shows both), the
 * active file, the count of navigations (`visit`), and how to show what a URL
 * names.
 */
export type HashSyncOptions = {
  restingStage: Stage | null;
  activeFile: WorkbenchFileId;
  visit: number;
  openFile: (id: WorkbenchFileId) => void;
  showHero: () => void;
};

/**
 * Keeps the URL hash in step with the screen at rest: `#/<file>` on the
 * workbench, no hash on the hero; a scroll stopped halfway keeps the last
 * one.
 *
 * @remarks
 * Opening a file (a new `visit`) or changing stage adds a history entry, so
 * the browser back and forward buttons walk through them. A file reached by
 * scrolling only renames the current entry, and so does the first sync, which
 * drops an unknown hash. Back and forward change the URL first, so the sync
 * they cause finds nothing to write. The visit does not count on the hero: a
 * file opened there is written when the workbench lands.
 */
export function useHashSync({
  restingStage,
  activeFile,
  visit,
  openFile,
  showHero,
}: HashSyncOptions) {
  const synced = useRef<{ stage: Stage; visit: number } | null>(null);
  const hash = restingStage && screenHash(restingStage, activeFile);
  const shownVisit = restingStage === 'workbench' ? visit : 0;

  useEffect(() => {
    const showUrl = () => {
      const file = fileFromHash(window.location.hash);

      if (file) {
        openFile(file);
      } else {
        showHero();
      }
    };

    window.addEventListener('popstate', showUrl);
    window.addEventListener('hashchange', showUrl);

    return () => {
      window.removeEventListener('popstate', showUrl);
      window.removeEventListener('hashchange', showUrl);
    };
  }, [openFile, showHero]);

  useEffect(() => {
    if (restingStage === null || hash === null) {
      return;
    }

    const last = synced.current;
    const navigated =
      last !== null &&
      (last.stage !== restingStage || last.visit !== shownVisit);
    synced.current = { stage: restingStage, visit: shownVisit };

    if (window.location.hash !== hash) {
      const url = hash || window.location.pathname + window.location.search;
      window.history[navigated ? 'pushState' : 'replaceState'](null, '', url);
    }
  }, [restingStage, hash, shownVisit]);
}
