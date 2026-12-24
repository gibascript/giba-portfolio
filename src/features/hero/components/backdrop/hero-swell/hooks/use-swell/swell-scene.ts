import {
  boxAround,
  boxesWithin,
  type Box,
} from '@/features/hero/utils/quiet-boxes';
import { isSideBySide, shoreline } from '@/features/hero/utils/shoreline';
import type { SandScene } from '@/hooks/use-sand-canvas';
import { startMoment } from '@/utils/sand-clock';
import { maxQuietBoxes, swellShader } from './swell-shader';

/**
 * The elements of each quiet area beside `host`: the one marked `data-quiet`
 * or, with the value `content`, what it holds, e.g. the names of a list whose
 * rows are much wider.
 */
function quietAreas(host: HTMLElement) {
  const marked = host.parentElement!.querySelectorAll<HTMLElement>(
    '[data-quiet]',
  );

  return [...marked].map((element) =>
    element.dataset.quiet === 'content'
      ? [...element.querySelectorAll(':not(:has(*))')]
      : [element],
  );
}

/** The boxes the swell keeps clear, in CSS pixels from the corner of `host`. */
function measureQuietBoxes(host: HTMLElement): Box[] {
  const area = host.getBoundingClientRect();
  // The stage may scale the hero while it leaves; the swell is drawn unscaled.
  const scale = area.width / host.offsetWidth || 1;

  return quietAreas(host).map((elements) => {
    const box = boxAround(
      elements.map((element) => element.getBoundingClientRect()),
    );

    return {
      left: (box.left - area.left) / scale,
      top: (box.top - area.top) / scale,
      right: (box.right - area.left) / scale,
      bottom: (box.bottom - area.top) / scale,
    };
  });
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

/** The swell behind the hero, fitted to the texts it keeps clear of. */
export const swellScene: SandScene = {
  fragmentShader: swellShader,
  transparent: false,
  still: { time: startMoment },
  watched: (host) => quietAreas(host).flat(),
  sendLayout: ({ gl, locate }, host) => {
    const width = host.offsetWidth;
    const boxes = measureQuietBoxes(host);

    gl.uniform1f(locate('wide'), Number(isSideBySide(width)));
    gl.uniform4fv(locate('quiet'), boxUniform(boxes));
    gl.uniform1fv(locate('shore'), shoreline(boxes, width));
  },
};
