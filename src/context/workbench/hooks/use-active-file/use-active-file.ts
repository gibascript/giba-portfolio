import { useState } from 'react';
import {
  workbenchFileIds,
  type WorkbenchFileId,
} from '@/constants/workbench-files';
import { cyclicStep } from '@/utils/cyclic-step';

/**
 * The file being read in the editor and the two ways it changes.
 *
 * @remarks
 * `openFile` and `stepFile` are navigations: they count a new `visit`, which
 * makes the editor scroll to the file and the URL gain a history entry.
 * `stepFile` goes `delta` files away in explorer order, wrapping at the ends.
 * `reachFile` only records that the visitor scrolled into another file.
 */
export type ActiveFile = {
  activeFile: WorkbenchFileId;
  visit: number;
  openFile: (id: WorkbenchFileId) => void;
  stepFile: (delta: number) => void;
  reachFile: (id: WorkbenchFileId) => void;
};

/**
 * Active file of the workbench, starting with `initialFile` (the one in the
 * URL, or about).
 */
export function useActiveFile(
  initialFile: WorkbenchFileId = workbenchFileIds[0],
): ActiveFile {
  const [current, setCurrent] = useState({ file: initialFile, visit: 0 });

  return {
    activeFile: current.file,
    visit: current.visit,
    openFile: (file) => setCurrent(({ visit }) => ({ file, visit: visit + 1 })),
    stepFile: (delta) =>
      setCurrent(({ file, visit }) => ({
        file: cyclicStep(workbenchFileIds, file, delta),
        visit: visit + 1,
      })),
    reachFile: (file) => setCurrent(({ visit }) => ({ file, visit })),
  };
}
