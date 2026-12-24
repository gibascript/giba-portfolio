import { grainSize } from '@/utils/sand-grain';
import { toneNames } from '@/utils/sand-shader';
import { hexOverBlack } from '@/utils/sand-tones';
import { openContext, releaseContext } from './sand-context';
import type {
  SandFrame,
  SandProgram,
  SandScene,
} from './use-sand-canvas.types';

/**
 * Draws a scene with WebGL: `fit` takes the size and the tones of the element
 * the canvas fills, `draw` paints a frame and `dispose` gives the context back
 * to the browser.
 */
export type SandRenderer = {
  fit: (host: HTMLElement) => void;
  draw: (frame: SandFrame) => void;
  dispose: () => void;
};

/** Corners of one triangle that covers the whole canvas, as x and y pairs. */
const coveringTriangle = new Float32Array([-1, -1, 3, -1, -1, 3]);

const vertexShader = `#version 300 es
layout(location = 0) in vec2 corner;

void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

function compile(
  gl: WebGL2RenderingContext,
  fragmentShader: string,
): SandProgram | null {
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

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  gl.useProgram(program);

  return { gl, locate: (uniform) => gl.getUniformLocation(program, uniform) };
}

function loadTriangle(gl: WebGL2RenderingContext) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, coveringTriangle, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
}

/** Fits `canvas` to `host`, in whole grains, and tells the shader about it. */
function sendSize(
  { gl, locate }: SandProgram,
  canvas: HTMLCanvasElement,
  host: HTMLElement,
) {
  const grain = grainSize(window.devicePixelRatio);
  canvas.width = Math.ceil(host.offsetWidth / grain);
  canvas.height = Math.ceil(host.offsetHeight / grain);
  canvas.style.width = `${canvas.width * grain}px`;
  canvas.style.height = `${canvas.height * grain}px`;

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform1f(locate('grain'), grain);
  gl.uniform2f(locate('size'), host.offsetWidth, canvas.height * grain);
}

function sendTones({ gl, locate }: SandProgram, host: HTMLElement) {
  const style = getComputedStyle(host);

  gl.uniform3fv(
    locate('tones'),
    toneNames.flatMap((name) =>
      hexOverBlack(style.getPropertyValue(`--swell-${name}`)),
    ),
  );
}

/**
 * Prepares the {@link SandRenderer} of `canvas`.
 *
 * @returns `null` where WebGL 2 is missing or only emulated in software, or
 * when the shader does not compile.
 */
export function createSandRenderer(
  canvas: HTMLCanvasElement,
  scene: SandScene,
): SandRenderer | null {
  const gl = openContext(canvas, scene.transparent);
  const program = gl && compile(gl, scene.fragmentShader);

  if (!program) {
    return null;
  }
  loadTriangle(gl);

  return {
    fit: (host) => {
      sendSize(program, canvas, host);
      sendTones(program, host);
      scene.sendLayout?.(program, host);
    },
    draw: (frame) => {
      Object.entries(frame).forEach(([uniform, value]) =>
        gl.uniform1f(program.locate(uniform), value),
      );
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose: () => releaseContext(gl),
  };
}
