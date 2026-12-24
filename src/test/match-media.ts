import { vi } from 'vitest';

/**
 * Replaces `window.matchMedia`, which jsdom lacks, with a fake whose answer
 * the test controls.
 *
 * @param matches - Whether every query matches at first.
 * @returns `setMatches`, which changes the answer and notifies the listeners.
 */
export function mockMatchMedia(matches = false) {
  let current = matches;
  const changes = new EventTarget();

  vi.stubGlobal('matchMedia', (query: string): Partial<MediaQueryList> => ({
    media: query,
    get matches() {
      return current;
    },
    addEventListener: changes.addEventListener.bind(changes),
    removeEventListener: changes.removeEventListener.bind(changes),
  }));

  return {
    setMatches(next: boolean) {
      current = next;
      changes.dispatchEvent(new Event('change'));
    },
  };
}
