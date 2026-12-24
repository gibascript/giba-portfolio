/**
 * Calls `onChange` when one of `elements` changes size (window, language, a
 * font that arrives late) and when the window moves to a screen with another
 * pixel ratio, until `signal` aborts.
 */
export function watchLayout(
  elements: Element[],
  onChange: () => void,
  signal: AbortSignal,
) {
  let reported = false;
  const observer = new ResizeObserver(() => {
    // The first report is the size the elements already had.
    if (reported) {
      onChange();
    }
    reported = true;
  });
  elements.forEach((element) => observer.observe(element));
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
