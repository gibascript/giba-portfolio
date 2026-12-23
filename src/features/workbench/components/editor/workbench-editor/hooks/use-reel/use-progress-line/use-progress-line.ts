import { useState } from 'react';
import { reelProgress } from '@/features/workbench/utils/reel';

/** The `ref` of the progress line, and how to paint it for a scrolled reel. */
export type ProgressLine = [
  setLine: (element: HTMLElement | null) => void,
  paint: (reel: HTMLElement) => void,
];

/**
 * Paints the share of the reel already read on the progress line, through the
 * `--reel-progress` CSS variable: no React render per frame.
 */
export function useProgressLine(): ProgressLine {
  const [line, setLine] = useState<HTMLElement | null>(null);

  const paint = (reel: HTMLElement) =>
    line?.style.setProperty('--reel-progress', String(reelProgress(reel)));

  return [setLine, paint];
}
