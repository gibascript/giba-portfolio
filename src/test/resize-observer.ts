import { vi } from 'vitest';

/**
 * Replaces `ResizeObserver`, which jsdom lacks, with a fake that only reports
 * when the test says so.
 *
 * @returns `notifyResize`, which calls every observer still observing.
 */
export function mockResizeObserver() {
  const observing = new Set<() => void>();

  vi.stubGlobal(
    'ResizeObserver',
    class {
      private readonly callback: () => void;

      constructor(callback: () => void) {
        this.callback = callback;
      }

      observe() {
        observing.add(this.callback);
      }

      disconnect() {
        observing.delete(this.callback);
      }
    },
  );

  return {
    notifyResize: () => [...observing].forEach((callback) => callback()),
  };
}
