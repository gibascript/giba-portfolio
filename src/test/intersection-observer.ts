import { vi } from 'vitest';

/**
 * Replaces `IntersectionObserver`, which jsdom lacks, with a fake where
 * nothing is on screen until the test says so.
 *
 * @returns `setOnScreen`, which reports an element as in or out of view to the
 * observers watching it.
 */
export function mockIntersectionObserver() {
  const watching = new Map<Element, (onScreen: boolean) => void>();

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly callback: (entries: object[]) => void;
      private readonly elements = new Set<Element>();

      constructor(callback: (entries: object[]) => void) {
        this.callback = callback;
      }

      observe(element: Element) {
        this.elements.add(element);
        watching.set(element, (isIntersecting) =>
          this.callback([{ target: element, isIntersecting }]),
        );
      }

      disconnect() {
        this.elements.forEach((element) => watching.delete(element));
      }
    },
  );

  return {
    setOnScreen: (element: Element, onScreen: boolean) =>
      watching.get(element)?.(onScreen),
  };
}
