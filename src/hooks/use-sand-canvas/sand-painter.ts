import { createSandRenderer, type SandRenderer } from './sand-renderer';
import type { SandFrame, SandScene, SandState } from './use-sand-canvas.types';
import { watchLayout } from './watch-layout';

/** `draw` paints a frame; `dispose` frees the canvas. */
export type SandPainter = {
  draw: (frame: SandFrame) => void;
  dispose: () => void;
};

type ContextWatcher = {
  inUse: () => boolean;
  onChange: (available: boolean) => void;
};

/**
 * Asks for the WebGL context of `canvas` back whenever the browser takes it
 * away, unless it was not `inUse`: one refused by the page stays lost.
 * `onChange` tells whether there is one: `false` once lost, `true` once it is
 * back.
 */
function watchContext(
  canvas: HTMLCanvasElement,
  { inUse, onChange }: ContextWatcher,
  signal: AbortSignal,
) {
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      if (inUse()) {
        // Without this, the browser never gives the context back.
        event.preventDefault();
        onChange(false);
      }
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', () => onChange(true), {
    signal,
  });
}

/**
 * Adds a canvas to `host` and keeps it fitted to the layout. When the browser
 * takes the WebGL context away, it asks for it back and rebuilds the renderer
 * once restored, on the last frame drawn.
 *
 * @param host - Element the canvas fills.
 * @param scene - What to draw.
 * @param onState - Told of every change of {@link SandState}.
 */
export function createSandPainter(
  host: HTMLElement,
  scene: SandScene,
  onState: (state: SandState) => void,
): SandPainter {
  const canvas = host.appendChild(document.createElement('canvas'));
  const watching = new AbortController();
  let renderer: SandRenderer | null = null;
  let current = scene.still;

  const fit = () => {
    renderer?.fit(host);
    renderer?.draw(current);
  };
  const build = (available: boolean) => {
    renderer = available ? createSandRenderer(canvas, scene) : null;
    onState(renderer ? 'live' : 'missing');
    fit();
  };
  const inUse = () => renderer !== null;

  watchContext(canvas, { inUse, onChange: build }, watching.signal);
  build(true);
  watchLayout([host, ...(scene.watched?.(host) ?? [])], fit, watching.signal);

  return {
    draw: (frame) => {
      current = frame;
      renderer?.draw(frame);
    },
    dispose: () => {
      watching.abort();
      renderer?.dispose();
      canvas.remove();
    },
  };
}
