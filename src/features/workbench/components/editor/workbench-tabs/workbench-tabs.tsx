import { Tab, Tabs, TabTrigger } from '@/components/tabs';
import {
  workbenchFileIds,
  workbenchFiles,
  type WorkbenchFileId,
} from '@/constants/workbench-files';
import { workbenchText } from '@/features/workbench/constants/workbench-text';
import type { Locale } from '@/utils/locale';
import { useTabInView } from './hooks/use-tab-in-view';

type WorkbenchTabsProps = {
  locale: Locale;
  activeFile: WorkbenchFileId;
  onOpenFile: (id: WorkbenchFileId) => void;
};

/** One tab per file, in explorer order, the active one always in view. */
export function WorkbenchTabs({
  locale,
  activeFile,
  onOpenFile,
}: WorkbenchTabsProps) {
  const setStrip = useTabInView(activeFile, locale);

  return (
    <Tabs
      ref={setStrip}
      role="group"
      aria-label={workbenchText[locale].openFiles}
      className="no-scrollbar"
    >
      {workbenchFileIds.map((fileId) => {
        const active = fileId === activeFile;

        return (
          <Tab key={fileId} active={active}>
            <TabTrigger
              icon={workbenchFiles[fileId].icon}
              aria-current={active ? 'page' : undefined}
              onClick={() => onOpenFile(fileId)}
            >
              {workbenchFiles[fileId].name[locale]}
            </TabTrigger>
          </Tab>
        );
      })}
    </Tabs>
  );
}
