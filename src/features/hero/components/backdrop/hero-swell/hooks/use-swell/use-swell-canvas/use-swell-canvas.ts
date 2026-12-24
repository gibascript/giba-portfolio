import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  createSwellPainter,
  type SwellPainter,
  type SwellState,
} from './swell-painter';

/**
 * Runs `callback` once the browser has shown a frame: the second one only
 * starts with the first on its way to the screen.
 *
 * @returns A function that cancels it.
 */
function afterPaint(callback: () => void) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(callback);
  });

  return () => cancelAnimationFrame(frame);
}

/**
 * Keeps a {@link SwellPainter} inside `host` while `enabled`. It only starts
 * after the first paint, so the page never waits for WebGL, and a mount undone
 * at once (Strict Mode) never creates a context.
 */
export function useSwellCanvas(
  host: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const [state, setState] = useState<SwellState>('waiting');
  const painter = useRef<SwellPainter>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const cancel = afterPaint(() => {
      if (host.current) {
        painter.current = createSwellPainter(host.current, setState);
      }
    });

    return () => {
      cancel();
      painter.current?.dispose();
      painter.current = null;
    };
  }, [host, enabled]);

  return { state, painter };
}
