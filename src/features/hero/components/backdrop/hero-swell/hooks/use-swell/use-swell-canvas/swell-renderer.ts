import { boxesWithin, type Box } from '@/features/hero/utils/quiet-boxes';
import { isSideBySide, shoreline } from '@/features/hero/utils/shoreline';
import { grainSize } from '@/features/hero/utils/swell-grain';
import type { SwellLayout } from './swell-layout';
import {
  coveringTriangle,
  fragmentShader,
  maxQuietBoxes,
  vertexShader,
} from './swell-shader';

/**
 * Draws the swell with WebGL: `fit` takes a new layout, `draw` paints a moment,
 * in seconds, and `dispose` gives the context back to the browser.
 */
export type SwellRenderer = {
  fit: (layout: SwellLayout) => void;
  draw: (moment: number) => void;
  dispose: () => void;
};

function compile(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  const sources = [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const;

  sources.forEach(([type, source]) => {
    const shader = gl.createShader(type);

    if (shader) {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
  });
  gl.linkProgram(program);

  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function loadTriangle(gl: WebGL2RenderingContext) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, coveringTriangle, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

/** Quiet boxes as the shader reads them; the spare ones lie far off. */
function boxUniform(boxes: Box[]) {
  const values = new Float32Array(maxQuietBoxes * 4).fill(-1e4);
  values.set(
    boxesWithin(boxes, maxQuietBoxes).flatMap((box) => [
      box.left,
      box.top,
      box.right,
      box.bottom,
    ]),
  );

  return values;
}

/** Sizes `canvas` in whole grains, covering the area; returns their side. */
function sizeCanvas(canvas: HTMLCanvasElement, layout: SwellLayout) {
  const grain = grainSize(layout.pixelRatio);
  canvas.width = Math.ceil(layout.width / grain);
  canvas.height = Math.ceil(layout.height / grain);
  canvas.style.width = `${canvas.width * grain}px`;
  canvas.style.height = `${canvas.height * grain}px`;

  return grain;
}

/** Hands `layout` to the shader of `program`, and fits `canvas` to it. */
function sendLayout(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  { canvas, layout }: { canvas: HTMLCanvasElement; layout: SwellLayout },
) {
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const grain = sizeCanvas(canvas, layout);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform1f(uniform('grain'), grain);
  gl.uniform2f(uniform('size'), layout.width, canvas.height * grain);
  gl.uniform1f(uniform('wide'), Number(isSideBySide(layout.width)));
  gl.uniform3fv(uniform('tones'), layout.tones);
  gl.uniform4fv(uniform('quiet'), boxUniform(layout.quiet));
  gl.uniform1fv(uniform('shore'), shoreline(layout.quiet, layout.width));
}

/**
 * Prepares the {@link SwellRenderer} of `canvas`.
 *
 * @returns `null` where WebGL 2 is missing or the shader does not compile.
 */
export function createSwellRenderer(
  canvas: HTMLCanvasElement,
): SwellRenderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  });
  const program = gl && compile(gl);

  if (!program) {
    return null;
  }

  const time = gl.getUniformLocation(program, 'time');
  gl.useProgram(program);
  loadTriangle(gl);

  return {
    fit: (layout) => sendLayout(gl, program, { canvas, layout }),
    draw: (moment) => {
      gl.uniform1f(time, moment);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}
