import { boxAround, type Box } from '@/features/hero/utils/quiet-boxes';
import { hexOverBlack } from '@/features/hero/utils/swell-tones';

/** The `--swell-*` colors, in the order of `tones` in the shader. */
const toneNames = ['deep', 'body', 'crest', 'spray', 'spark'];

/**
 * What the swell is drawn from, in CSS pixels: the size of its area, the
 * device `pixelRatio`, its `tones` (three channels each, 0 to 1) and the
 * `quiet` boxes it keeps clear, from the top left of the area.
 */
export type SwellLayout = {
  width: number;
  height: number;
  pixelRatio: number;
  tones: number[];
  quiet: Box[];
};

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

/** Reads the {@link SwellLayout} of `host` from the page. */
export function measureSwell(host: HTMLElement): SwellLayout {
  const area = host.getBoundingClientRect();
  const style = getComputedStyle(host);
  // The stage scales the hero while it leaves; the swell is drawn unscaled.
  const scale = area.width / host.offsetWidth || 1;

  return {
    width: host.offsetWidth,
    height: host.offsetHeight,
    pixelRatio: window.devicePixelRatio,
    tones: toneNames.flatMap((name) =>
      hexOverBlack(style.getPropertyValue(`--swell-${name}`)),
    ),
    quiet: quietAreas(host).map((elements) => {
      const box = boxAround(
        elements.map((element) => element.getBoundingClientRect()),
      );

      return {
        left: (box.left - area.left) / scale,
        top: (box.top - area.top) / scale,
        right: (box.right - area.left) / scale,
        bottom: (box.bottom - area.top) / scale,
      };
    }),
  };
}

/**
 * Calls `onChange` when `host` or a quiet area beside it changes size (window,
 * language, a font that arrives late) and when the window moves to a screen
 * with another pixel ratio, until `signal` aborts.
 */
export function watchSwellLayout(
  host: HTMLElement,
  onChange: () => void,
  signal: AbortSignal,
) {
  const observer = new ResizeObserver(onChange);
  [host, ...quietAreas(host).flat()].forEach((element) =>
    observer.observe(element),
  );
  signal.addEventListener('abort', () => observer.disconnect());

  // A query only tells when its own ratio stops matching, hence a new one.
  const watchPixelRatio = () =>
    window
      .matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`)
      .addEventListener(
        'change',
        () => {
          onChange();
          watchPixelRatio();
        },
        { once: true, signal },
      );
  watchPixelRatio();
}
