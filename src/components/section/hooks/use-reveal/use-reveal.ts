import { useEffect, useState } from 'react';

/**
 * The element must rise past the bottom tenth of the screen to count as seen.
 */
const rootMargin = '0px 0px -10% 0px';

/** The `ref` of the element to reveal, and whether it was already seen. */
export type Reveal = [
  observe: (element: HTMLElement | null) => void,
  revealed: boolean,
];

/**
 * Tells when an element is first seen, once.
 *
 * @remarks
 * Any visible pixel counts (threshold 0): a section on a phone is many screens
 * tall, and would never reach a share of itself in view.
 */
export function useReveal(): Reveal {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!element || revealed) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
        }
      },
      { rootMargin },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [element, revealed]);

  return [setElement, revealed];
}
