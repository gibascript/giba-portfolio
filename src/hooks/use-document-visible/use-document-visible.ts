import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);

  return () => document.removeEventListener('visibilitychange', onChange);
}

/** Whether the page is on screen, not in a background tab or minimized. */
export function useDocumentVisible() {
  return useSyncExternalStore(subscribe, () => !document.hidden);
}
