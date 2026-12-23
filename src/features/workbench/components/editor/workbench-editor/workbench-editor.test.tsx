import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { mockResizeObserver } from '@/test/resize-observer';
import { WorkbenchEditor } from './workbench-editor';

describe('WorkbenchEditor', () => {
  it('shows the files as main content, with line numbers hidden from screen readers', () => {
    const { notifyResize } = mockResizeObserver();
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
    render(
      <WorkbenchEditor
        activeFile="about"
        visit={0}
        showing
        onReachFile={vi.fn()}
      >
        <div data-chapter="about">
          <h2>Sobre</h2>
        </div>
      </WorkbenchEditor>,
    );
    act(() => notifyResize());

    const editor = screen.getByRole('main');
    expect(editor).toContainElement(
      screen.getByRole('heading', { name: 'Sobre' }),
    );
    expect(screen.getByText('1 2 3').closest('[aria-hidden]')).not.toBeNull();
  });
});
