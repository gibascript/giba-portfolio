import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useDocumentVisible } from './use-document-visible';

function setHidden(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
}

describe('useDocumentVisible', () => {
  it('follows the page to the background and back', () => {
    const { result } = renderHook(() => useDocumentVisible());

    expect(result.current).toBe(true);

    setHidden(true);
    expect(result.current).toBe(false);

    setHidden(false);
    expect(result.current).toBe(true);
  });
});
