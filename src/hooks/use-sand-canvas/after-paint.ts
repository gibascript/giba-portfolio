/**
 * Runs `callback` once the browser has shown a frame: the second one only
 * starts with the first on its way to the screen.
 *
 * @returns A function that cancels it.
 */
export function afterPaint(callback: () => void) {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(callback);
  });

  return () => cancelAnimationFrame(frame);
}
