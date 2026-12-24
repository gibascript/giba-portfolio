import { useState, type RefObject } from 'react';
import { mediaQueries } from '@/constants/media-queries';
import { useDocumentVisible } from '@/hooks/use-document-visible';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useSwellCanvas } from './use-swell-canvas';
import { useSwellClock } from './use-swell-clock';

/**
 * Paints the swell inside `host`. It moves while the page is visible, unless
 * `paused` or with reduced motion, which hold the current frame. Paused from
 * the start (a link to a section), it creates nothing until first shown.
 *
 * @returns The {@link SwellState}, for the styles to show the canvas or the
 * CSS fallback.
 */
export function useSwell(
  host: RefObject<HTMLElement | null>,
  paused: boolean,
) {
  const reducedMotion = useMediaQuery(mediaQueries.reducedMotion);
  const documentVisible = useDocumentVisible();
  const [started, setStarted] = useState(!paused);
  const swell = useSwellCanvas(host, started);
  useSwellClock(swell.painter, documentVisible && !paused && !reducedMotion);

  if (!paused && !started) {
    setStarted(true);
  }

  return swell.state;
}
