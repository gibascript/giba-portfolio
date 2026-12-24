import { vi } from 'vitest';

/**
 * Replaces the canvas contexts, which jsdom lacks. Without WebGL (the default
 * of the setup) a canvas gives none; with it, one that accepts every call and
 * only counts the frames drawn.
 *
 * @param available - Whether the browser has WebGL.
 * @returns `framesDrawn`, over every canvas so far; `contextsOpen`, how many
 * were given and not released; and `loseContext` and `restoreContext`, which
 * act on a canvas as the browser would. `loseContext` tells whether the page
 * asked for the context back.
 */
export function mockWebGl(available: boolean) {
  let framesDrawn = 0;
  const open = new Set<HTMLCanvasElement>();

  const createContext = (canvas: HTMLCanvasElement) => {
    const calls: Record<string, () => unknown> = {
      createProgram: () => ({}),
      getProgramParameter: () => true,
      drawArrays: () => {
        framesDrawn += 1;
      },
      getExtension: () => ({ loseContext: () => open.delete(canvas) }),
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
