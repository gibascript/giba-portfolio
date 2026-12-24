import { isMaskedRenderer, isSoftwareRenderer } from '@/utils/webgl-renderer';

/**
 * Name of the renderer behind `gl`. The extension that unmasks it is only read
 * where needed, since Firefox, which never masks it, warns that it is
 * deprecated.
 */
function rendererName(gl: WebGL2RenderingContext): string {
  const name = gl.getParameter(gl.RENDERER);
  const unmasked =
    isMaskedRenderer(name) && gl.getExtension('WEBGL_debug_renderer_info');

  return unmasked ? gl.getParameter(unmasked.UNMASKED_RENDERER_WEBGL) : name;
}

/** Gives the context back to the browser, which keeps few of them. */
export function releaseContext(gl: WebGL2RenderingContext) {
  gl.getExtension('WEBGL_lose_context')?.loseContext();
}

/**
 * Opens the WebGL 2 context of `canvas`, where the page shows through if
 * `transparent`.
 *
 * @returns `null` where WebGL 2 is missing or emulated in software. Some
 * browsers give a context in the latter case despite
 * `failIfMajorPerformanceCaveat`; it is released.
 */
export function openContext(canvas: HTMLCanvasElement, transparent: boolean) {
  const gl = canvas.getContext('webgl2', {
    alpha: transparent,
    antialias: false,
    depth: false,
    failIfMajorPerformanceCaveat: true,
    powerPreference: 'low-power',
  });

  if (gl && isSoftwareRenderer(rendererName(gl))) {
    releaseContext(gl);

    return null;
  }

  return gl;
}
