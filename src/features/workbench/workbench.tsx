import { useId, type ComponentType } from 'react';
import {
  workbenchFileIds,
  workbenchFiles,
  type WorkbenchFileId,
} from '@/constants/workbench-files';
import { useLocaleContext } from '@/context/locale/use-locale-context';
import { useWorkbenchContext } from '@/context/workbench/use-workbench-context';
import { WorkbenchTitleBar } from '@/features/workbench/components/chrome/workbench-title-bar';
import { WorkbenchEditor } from '@/features/workbench/components/editor/workbench-editor';
import { WorkbenchPager } from '@/features/workbench/components/editor/workbench-pager';
import { WorkbenchTabs } from '@/features/workbench/components/editor/workbench-tabs';
import { WorkbenchExplorer } from '@/features/workbench/components/explorer/workbench-explorer';
import { projectName } from '@/features/workbench/constants/workbench-text';
import { useExplorerDrawer } from '@/features/workbench/hooks/use-explorer-drawer';

type WorkbenchProps = {
  files: Record<WorkbenchFileId, ComponentType>;
};

/**
 * The editor workbench: title bar, explorer, tabs, file path and the editor
 * with every file stacked, each with its pager. `files` holds the section of
 * each file, given by the app so that this feature does not import the others.
 */
export default function Workbench({ files }: WorkbenchProps) {
  const locale = useLocaleContext();
  const workbench = useWorkbenchContext();
  const drawer = useExplorerDrawer(`${workbench.stage}/${workbench.visit}`);
  const explorerId = useId();
  const fileName = workbenchFiles[workbench.activeFile].name[locale.locale];

  return (
    <div className="flex h-full flex-col bg-surface">
      <WorkbenchTitleBar
        locale={locale.locale}
        fileName={fileName}
        explorerId={explorerId}
        explorerOpen={drawer.open}
        onToggleExplorer={drawer.toggle}
        onHome={() => workbench.showStage('hero')}
        onOpenPalette={workbench.openPalette}
      />
      <div className="relative flex min-h-0 flex-1">
        <WorkbenchExplorer
          id={explorerId}
          locale={locale.locale}
          activeFile={workbench.activeFile}
          open={drawer.open}
          onOpenFile={workbench.openFile}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <WorkbenchTabs
            locale={locale.locale}
            activeFile={workbench.activeFile}
            onOpenFile={workbench.openFile}
          />
          <p className="flex h-6 shrink-0 items-center gap-1.5 px-4 text-md text-muted">
            <span>{projectName}</span>
            <span aria-hidden className="text-faint">
              ›
            </span>
            <span className="text-body">{fileName}</span>
          </p>
          <WorkbenchEditor
            activeFile={workbench.activeFile}
            visit={workbench.visit}
            showing={workbench.stage === 'workbench'}
            onReachFile={workbench.reachFile}
          >
            {workbenchFileIds.map((fileId) => {
              const File = files[fileId];

              return (
                <div
                  key={fileId}
                  data-chapter={fileId}
                  className="flex min-h-chapter flex-col justify-between gap-16 pt-8 pb-20 last:min-h-chapter-last"
                >
                  <File />
                  <WorkbenchPager
                    locale={locale.locale}
                    file={fileId}
                    active={fileId === workbench.activeFile}
                    shortcutsEnabled={workbench.shortcutsEnabled}
                    onOpenFile={workbench.openFile}
                  />
                </div>
              );
            })}
          </WorkbenchEditor>
        </div>
      </div>
    </div>
  );
}
