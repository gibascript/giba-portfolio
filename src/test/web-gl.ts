import { vi } from 'vitest';

/** The name Chromium and Safari give to every renderer. */
const maskedRenderer = 'WebKit WebGL';

/**
 * Replaces the canvas contexts, which jsdom lacks. Without WebGL (the default
 * of the setup) a canvas gives none; with it, one that accepts every call and
 * only counts the frames drawn.
 *
 * @param available - Whether the browser has WebGL.
 * @param renderer - Real name of the renderer, masked as Chromium does.
 * @returns `framesDrawn`, over every canvas so far; `contextsOpen`, how many
 * were given and not released; and `loseContext` and `restoreContext`, which
 * act on a canvas as the browser would. `loseContext` tells whether the page
 * asked for the context back.
 */
export function mockWebGl(
  available: boolean,
  renderer = 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3, Unspecified Version)',
) {
  let framesDrawn = 0;
  const open = new Set<HTMLCanvasElement>();

  const createContext = (canvas: HTMLCanvasElement) => {
    const extensions: Record<string, unknown> = {
      WEBGL_debug_renderer_info: { UNMASKED_RENDERER_WEBGL: 'unmasked' },
      WEBGL_lose_context: { loseContext: () => open.delete(canvas) },
    };
    const calls: Record<string, (name: string) => unknown> = {
      createProgram: () => ({}),
      getProgramParameter: () => true,
      drawArrays: () => {
        framesDrawn += 1;
      },
      getExtension: (name) => extensions[name] ?? null,
      getParameter: (name) => (name === 'unmasked' ? renderer : maskedRenderer),
    };

    return new Proxy(calls, {
      get: (target, name: string) => target[name] ?? (() => null),
    });
  };

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function getContext(this: HTMLCanvasElement) {
      if (!available) {
        return null;
      }
      open.add(this);

      return createContext(this) as unknown as RenderingContext;
    } as HTMLCanvasElement['getContext'],
  );

  return {
    framesDrawn: () => framesDrawn,
    contextsOpen: () => open.size,
    loseContext: (canvas: HTMLCanvasElement) =>
      !canvas.dispatchEvent(
        new Event('webglcontextlost', { cancelable: true }),
      ),
    restoreContext: (canvas: HTMLCanvasElement) =>
      canvas.dispatchEvent(new Event('webglcontextrestored')),
  };
}
