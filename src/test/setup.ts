import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { installDialogPolyfill } from './dialog';
import { mockIntersectionObserver } from './intersection-observer';
import { mockMatchMedia } from './match-media';
import { mockResizeObserver } from './resize-observer';
import { installScrollToPolyfill } from './scroll-to';

installDialogPolyfill();
installScrollToPolyfill();

// jsdom has none of these; tests start with no media query matching, and with
// observers that report nothing.
beforeEach(() => {
  mockMatchMedia(false);
  mockIntersectionObserver();
  mockResizeObserver();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
