import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';
import { afterPaint } from './after-paint';
import { createSandPainter, type SandPainter } from './sand-painter';
import type { SandFrame, SandScene, SandState } from './use-sand-canvas.types';

/**
 * A canvas of animated sand. `open` creates it, once, and `openSoon` does it
 * after the next paint (it returns how to cancel), so that the page never waits
 * for WebGL; `draw` paints a frame, if open; `close` frees the canvas.
 */
export type SandCanvas = {
  open: () => void;
  openSoon: () => () => void;
  draw: (frame: SandFrame) => void;
  close: () => void;
};

/**
 * Manages the WebGL canvas that draws `scene` inside `host`, closed on unmount.
 *
 * @param host - Element the canvas fills, with the `sand-canvas` utility.
 * @param scene - What to draw; must not change.
 * @param onState - Told of every change of {@link SandState}, at once.
 */
export function useSandCanvas(
  host: RefObject<HTMLElement | null>,
  scene: SandScene,
  onState: (state: SandState) => void,
): SandCanvas {
  const painter = useRef<SandPainter | null>(null);

  const open = () => {
    if (host.current && !painter.current) {
      painter.current = createSandPainter(host.current, scene, onState);
    }
  };
  const close = () => {
    if (painter.current) {
      painter.current.dispose();
      painter.current = null;
      onState('waiting');
    }
  };

  const unmounted = useEffectEvent(close);
  useEffect(() => () => unmounted(), []);

  return {
    open,
    openSoon: () => afterPaint(open),
    draw: (frame) => painter.current?.draw(frame),
    close,
  };
}
