import { useState, type PropsWithChildren } from 'react';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import { useLocaleContext } from '@/context/locale/use-locale-context';
import { useClipboard } from '@/hooks/use-clipboard';
import { useActiveFile } from './hooks/use-active-file';
import { useHashSync } from './hooks/use-hash-sync';
import { usePalette } from './hooks/use-palette';
import { useShortcutsPreference } from './hooks/use-shortcuts-preference';
import { useSingleKeyShortcuts } from './hooks/use-single-key-shortcuts';
import { useStageMotion } from './hooks/use-stage-motion';
import { fileFromHash } from './utils/file-hash';
import { WorkbenchContext } from './workbench-context';

/**
 * Provides the {@link WorkbenchContext}: active file, stage transition, command
 * palette, shortcuts preference and clipboard.
 *
 * @remarks
 * A URL naming a file (`#/projects`) opens straight on the workbench with that
 * file, and the hash follows the screen from then on. Opening or stepping to
 * a file from anywhere also brings the workbench up. The single-key shortcuts
 * listen while enabled and the palette is closed.
 */
export function WorkbenchProvider({ children }: PropsWithChildren) {
  const locale = useLocaleContext();
  const [initialFile] = useState(() => fileFromHash(window.location.hash));
  const files = useActiveFile(initialFile ?? undefined);
  const stageMotion = useStageMotion(initialFile ? 'workbench' : 'hero');
  const palette = usePalette();
  const shortcuts = useShortcutsPreference();
  const clipboard = useClipboard();

  const openFile = (id: WorkbenchFileId) => {
    files.openFile(id);
    stageMotion.showStage('workbench');
  };
  const stepFile = (delta: number) => {
    files.stepFile(delta);
    stageMotion.showStage('workbench');
  };
  const showHero = () => stageMotion.showStage('hero');

  useHashSync({
    restingStage:
      stageMotion.heroVisible === stageMotion.workbenchVisible
        ? null
        : stageMotion.stage,
    activeFile: files.activeFile,
    visit: files.visit,
    openFile,
    showHero,
  });
  useSingleKeyShortcuts({
    enabled: shortcuts.shortcutsEnabled && !palette.paletteOpen,
    stage: stageMotion.stage,
    handlers: {
      toggleLocale: locale.toggleLocale,
      openWorkbench: () => stageMotion.showStage('workbench'),
      openFile,
      stepFile,
      goHome: showHero,
    },
  });

  return (
    <WorkbenchContext
      value={{
        ...files,
        ...stageMotion,
        ...palette,
        ...shortcuts,
        clipboard,
        openFile,
        stepFile,
      }}
    >
      {children}
    </WorkbenchContext>
  );
}
