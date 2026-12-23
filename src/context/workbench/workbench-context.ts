import { createContext } from 'react';
import type { Clipboard } from '@/hooks/use-clipboard';
import type { ActiveFile } from './hooks/use-active-file';
import type { Palette } from './hooks/use-palette';
import type { ShortcutsPreference } from './hooks/use-shortcuts-preference';
import type { StageMotion } from './hooks/use-stage-motion';

/**
 * State shared by the hero, the workbench, the command palette and the status
 * bar: the active file, the hero ↔ workbench transition, the palette, the
 * single-key shortcuts preference, and the clipboard, whose "copied" feedback
 * shows in the status bar wherever the copy happened. Opening a file also
 * shows the workbench.
 */
export type WorkbenchContextValue = ActiveFile &
  StageMotion &
  Palette &
  ShortcutsPreference & {
    clipboard: Clipboard;
  };

/** Holds the {@link WorkbenchContextValue} given by `WorkbenchProvider`. */
export const WorkbenchContext = createContext<WorkbenchContextValue | null>(
  null,
);
