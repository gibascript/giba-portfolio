import { Kbd } from '@/components/kbd';
import {
  workbenchFileIds,
  workbenchFiles,
  type WorkbenchFileId,
} from '@/constants/workbench-files';
import { workbenchText } from '@/features/workbench/constants/workbench-text';
import { cyclicStep } from '@/utils/cyclic-step';
import type { Locale } from '@/utils/locale';

type WorkbenchPagerProps = {
  locale: Locale;
  file: WorkbenchFileId;
  active: boolean;
  shortcutsEnabled: boolean;
  onOpenFile: (id: WorkbenchFileId) => void;
};

/**
 * Previous and next file buttons at the end of a `file`, with the `[` and `]`
 * keys while the single-key shortcuts are on. The ends wrap: after the last
 * file comes the first. The keys step from the active file, so only its pager
 * announces them. A group, not a `nav`: one landmark per file would be noise.
 */
export function WorkbenchPager({
  locale,
  file,
  active,
  shortcutsEnabled,
  onOpenFile,
}: WorkbenchPagerProps) {
  const text = workbenchText[locale];
  const previous = workbenchFiles[cyclicStep(workbenchFileIds, file, -1)];
  const next = workbenchFiles[cyclicStep(workbenchFileIds, file, 1)];
  const keysApply = active && shortcutsEnabled;

  return (
    <div
      role="group"
      aria-label={text.pager(workbenchFiles[file].name[locale])}
      className="flex justify-between gap-4 border-t border-subtle pt-5 font-mono text-md"
    >
      <button
        type="button"
        aria-label={text.previousFile(previous.name[locale])}
        aria-keyshortcuts={keysApply ? '[' : undefined}
        onClick={() => onOpenFile(previous.id)}
        className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-strong"
      >
        {shortcutsEnabled && <Kbd>[</Kbd>}
        <span>← {previous.name[locale]}</span>
      </button>
      <button
        type="button"
        aria-label={text.nextFile(next.name[locale])}
        aria-keyshortcuts={keysApply ? ']' : undefined}
        onClick={() => onOpenFile(next.id)}
        className="flex items-center gap-2 rounded-sm px-2 py-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-strong"
      >
        <span>{next.name[locale]} →</span>
        {shortcutsEnabled && <Kbd>]</Kbd>}
      </button>
    </div>
  );
}
