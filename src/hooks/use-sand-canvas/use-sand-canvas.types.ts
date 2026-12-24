/**
 * What shows of a sand canvas: nothing yet (`waiting`), the canvas (`live`) or
 * the fallback of who uses it (`missing`): without WebGL 2, where only a slow
 * software renderer has it, or while the context is lost.
 */
export type SandState = 'waiting' | 'live' | 'missing';

/** Values of the `float` uniforms that change from one frame to the next. */
export type SandFrame = Record<string, number>;

/** A linked shader, and where each of its uniforms is. */
export type SandProgram = {
  gl: WebGL2RenderingContext;
  locate: (uniform: string) => WebGLUniformLocation | null;
};

/**
 * What a sand canvas draws: a fragment shader that starts with `sandShader`.
 *
 * @remarks
 * `transparent` lets the page show where the shader leaves it. `still` is the
 * frame drawn as the canvas opens, which also warms the shader up. A shader that
 * depends on more than the size of the canvas also gives the elements to watch
 * besides it (`watched`), and sends the uniforms of its own whenever the layout
 * changes (`sendLayout`).
 */
export type SandScene = {
  fragmentShader: string;
  transparent: boolean;
  still: SandFrame;
  watched?: (host: HTMLElement) => Element[];
  sendLayout?: (program: SandProgram, host: HTMLElement) => void;
};
