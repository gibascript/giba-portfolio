import type { Localized } from '@/utils/locale';

type WorkbenchText = {
  openFiles: string;
  pager: (fileName: string) => string;
  previousFile: (fileName: string) => string;
  nextFile: (fileName: string) => string;
};

/** Name of the project folder, on the explorer, the title and the path. */
export const projectName = 'portfolio';

/** Labels of the workbench chrome. */
export const workbenchText: Localized<WorkbenchText> = {
  pt: {
    openFiles: 'Arquivos abertos',
    pager: (fileName) => `Arquivos vizinhos de ${fileName}`,
    previousFile: (fileName) => `Arquivo anterior: ${fileName}`,
    nextFile: (fileName) => `Próximo arquivo: ${fileName}`,
  },
  en: {
    openFiles: 'Open files',
    pager: (fileName) => `Files next to ${fileName}`,
    previousFile: (fileName) => `Previous file: ${fileName}`,
    nextFile: (fileName) => `Next file: ${fileName}`,
  },
};
