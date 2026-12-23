import type { PropsWithChildren } from 'react';
import type { WorkbenchFileId } from '@/constants/workbench-files';
import { useLineCount } from './hooks/use-line-count';
import { useReel } from './hooks/use-reel';

type WorkbenchEditorProps = PropsWithChildren<{
  activeFile: WorkbenchFileId;
  visit: number;
  showing: boolean;
  onReachFile: (id: WorkbenchFileId) => void;
}>;

/**
 * The editor area: every file stacked in one native scroll, with the line
 * numbers on the left, as tall as the content, and the reading progress as a
 * thin line on top, outside the fade of the edges.
 *
 * @remarks
 * Each file in `children` sits in an element named by `data-chapter`. A new
 * `visit` scrolls to `activeFile`, animated while the editor is `showing`;
 * scrolling into another file calls `onReachFile`. The scroll container takes
 * focus by script only, so that the arrow keys scroll it.
 */
export function WorkbenchEditor({
  activeFile,
  visit,
  showing,
  onReachFile,
  children,
}: WorkbenchEditorProps) {
  const [measureContent, lines] = useLineCount();
  const { setReel, setProgressLine } = useReel({
    activeFile,
    visit,
    showing,
    onReachFile,
  });

  return (
    <div className="relative min-h-0 flex-1">
      <main
        ref={setReel}
        tabIndex={-1}
        className="no-scrollbar reel h-full overflow-x-hidden overflow-y-auto overscroll-contain focus-visible:shadow-none"
      >
        <div ref={measureContent} className="relative pr-8 pl-gutter">
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 w-gutter overflow-hidden pt-8 pr-5 text-right font-mono text-lg leading-code whitespace-pre text-faint select-none"
          >
            {Array.from({ length: lines }, (_, index) => index + 1).join('\n')}
          </div>
          <div className="max-w-editor">{children}</div>
        </div>
      </main>
      <div
        ref={setProgressLine}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 reel-progress h-px bg-accent"
      />
    </div>
  );
}
