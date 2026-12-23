import type { WorkbenchFileId } from '@/constants/workbench-files';
import type { ReelChapter } from '@/features/workbench/utils/reel';

/**
 * Measures the chapters stacked in `reel`: its descendants marked with
 * `data-chapter`, named after their file.
 */
export function measureChapters(reel: HTMLElement): ReelChapter[] {
  const { top } = reel.getBoundingClientRect();

  return Array.from(
    reel.querySelectorAll<HTMLElement>('[data-chapter]'),
    (chapter) => {
      const rect = chapter.getBoundingClientRect();

      return {
        file: chapter.dataset.chapter as WorkbenchFileId,
        start: rect.top - top,
        height: rect.height,
      };
    },
  );
}
