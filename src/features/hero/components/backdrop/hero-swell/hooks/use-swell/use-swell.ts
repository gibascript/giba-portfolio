import { useEffect, useState, type RefObject } from 'react';
import { mediaQueries } from '@/constants/media-queries';
import { useDocumentVisible } from '@/hooks/use-document-visible';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useSandCanvas, type SandState } from '@/hooks/use-sand-canvas';
import { useSandClock } from '@/hooks/use-sand-clock';
import { swellScene } from './swell-scene';

/**
 * Paints the swell inside `host`. It moves while the page is visible, unless
 * `paused` or with reduced motion, which hold the current frame. Paused from
 * the start (a link to a section), it creates nothing until first shown.
 *
 * @returns The {@link SandState}, for the styles to show the canvas or the CSS
 * fallback.
 */
export function useSwell(
  host: RefObject<HTMLElement | null>,
  paused: boolean,
) {
  const reducedMotion = useMediaQuery(mediaQueries.reducedMotion);
  const documentVisible = useDocumentVisible();
  const [state, setState] = useState<SandState>('waiting');
  const [started, setStarted] = useState(!paused);
  const { openSoon, draw } = useSandCanvas(host, swellScene, setState);
  const held = paused || reducedMotion || !documentVisible;

  if (!paused && !started) {
    setStarted(true);
  }

  useEffect(() => (started ? openSoon() : undefined), [started, openSoon]);
  useSandClock((moment) => draw({ time: moment }), state === 'live' && !held);

  return state;
}
