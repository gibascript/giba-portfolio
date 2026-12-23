import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockResizeObserver } from '@/test/resize-observer';
import { useLineCount } from './use-line-count';

function contentOf(height: number) {
  const element = document.createElement('div');
  Object.defineProperty(element, 'offsetHeight', { value: height });

  return element;
}

describe('useLineCount', () => {
  it('counts a line per started 20px row of the content', () => {
    const { notifyResize } = mockResizeObserver();
    const { result } = renderHook(() => useLineCount());

    act(() => result.current[0](contentOf(1010)));
    act(() => notifyResize());

    expect(result.current[1]).toBe(51);
  });
});
