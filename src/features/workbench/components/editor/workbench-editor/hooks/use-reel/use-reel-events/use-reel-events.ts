import { useEffect, useEffectEvent } from 'react';

/**
 * The `reel` to listen on, and what to do when it scrolls (at most once per
 * frame), when the visitor takes over the scrolling (wheel, touch or a
 * scrolling key) and when its size or its content's changes.
 */
export type ReelEventsOptions = {
  reel: HTMLElement | null;
  onScroll: (reel: HTMLElement) => void;
  onTakeOver: (reel: HTMLElement) => void;
  onResize: (reel: HTMLElement) => void;
};

/** Keys that scroll the focused scroll container. */
const scrollKeys = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

/**
 * Listens to the reel without ever blocking its native scrolling: every
 * listener is passive.
 */
export function useReelEvents({
  reel,
  onScroll,
  onTakeOver,
  onResize,
}: ReelEventsOptions) {
  const scrolled = useEffectEvent(onScroll);
  const takenOver = useEffectEvent(onTakeOver);
  const resized = useEffectEvent(onResize);

  useEffect(() => {
    if (!reel) {
      return;
    }

    const listeners = new AbortController();
    listenToScroll(reel, listeners.signal, () => scrolled(reel));
    listenToTakeOver(reel, listeners.signal, () => takenOver(reel));

    const observer = new ResizeObserver(() => resized(reel));
    observer.observe(reel);
    Array.from(reel.children, (content) => observer.observe(content));

    return () => {
      listeners.abort();
      observer.disconnect();
    };
  }, [reel]);
}

function listenToScroll(
  reel: HTMLElement,
  signal: AbortSignal,
  onFrame: () => void,
) {
  let frame = 0;
  const schedule = () => {
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      onFrame();
    });
  };

  reel.addEventListener('scroll', schedule, { passive: true, signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));
}

function listenToTakeOver(
  reel: HTMLElement,
  signal: AbortSignal,
  onTakeOver: () => void,
) {
  const options = { passive: true, signal };

  reel.addEventListener('touchstart', onTakeOver, options);
  reel.addEventListener(
    'wheel',
    (event) => event.deltaY !== 0 && onTakeOver(),
    options,
  );
  reel.addEventListener(
    'keydown',
    (event) => scrollKeys.has(event.key) && onTakeOver(),
    options,
  );
}
