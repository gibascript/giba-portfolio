import { startMoment } from '@/features/hero/utils/swell-clock';
import { measureSwell, watchSwellLayout } from './swell-layout';
import { createSwellRenderer, type SwellRenderer } from './swell-renderer';

/**
 * What shows of the swell: nothing yet (`waiting`), the canvas (`live`) or the
 * CSS fallback (`missing`), without WebGL 2 or while its context is lost.
 */
export type SwellState = 'waiting' | 'live' | 'missing';

/** `draw` paints a moment, in seconds; `dispose` frees the canvas. */
export type SwellPainter = {
  draw: (moment: number) => void;
  dispose: () => void;
};

/**
 * Asks for the WebGL context of `canvas` back whenever the browser takes it
 * away, and tells when it is lost and when it is back.
 */
function watchContext(
  canvas: HTMLCanvasElement,
  on: { lost: () => void; restored: () => void },
  signal: AbortSignal,
) {
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      // Without this, the browser never gives the context back.
      event.preventDefault();
      on.lost();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', on.restored, { signal });
}

/**
 * Adds a canvas to `host` and keeps it fitted to the layout. When the browser
 * takes the WebGL context away, it asks for it back and rebuilds the renderer
 * once restored, at the moment it was.
 *
 * @param host - Element the canvas fills.
 * @param onState - Told of every change of {@link SwellState}.
 */
export function createSwellPainter(
  host: HTMLElement,
  onState: (state: SwellState) => void,
): SwellPainter {
  const canvas = document.createElement('canvas');
  const watching = new AbortController();
  let renderer: SwellRenderer | null = null;
  let current = startMoment;

  const fit = () => {
    renderer?.fit(measureSwell(host));
    renderer?.draw(current);
  };
  const build = () => {
    renderer = createSwellRenderer(canvas);
    fit();
    onState(renderer ? 'live' : 'missing');
  };
  const lose = () => {
    renderer = null;
    onState('missing');
  };

  host.append(canvas);
  watchContext(canvas, { lost: lose, restored: build }, watching.signal);
  watchSwellLayout(host, fit, watching.signal);
  build();

  return {
    draw: (moment) => {
      current = moment;
      renderer?.draw(moment);
    },
    dispose: () => {
      watching.abort();
      renderer?.dispose();
      canvas.remove();
    },
  };
}
