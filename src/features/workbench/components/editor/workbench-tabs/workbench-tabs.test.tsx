import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockResizeObserver } from '@/test/resize-observer';
import { WorkbenchTabs } from './workbench-tabs';

describe('WorkbenchTabs', () => {
  it('shows every file, marking the active one, and opens the clicked one', async () => {
    const onOpenFile = vi.fn();
    render(
      <WorkbenchTabs locale="pt" activeFile="about" onOpenFile={onOpenFile} />,
    );

    expect(screen.getAllByRole('button').map((tab) => tab.textContent)).toEqual(
      [
        'sobre.md',
        'experiencia.ts',
        'projetos.tsx',
        'certificacoes.json',
        'stack.yaml',
        'formacao.md',
        'depoimentos.md',
        'contato.sh',
      ],
    );
    expect(screen.getByRole('button', { name: 'sobre.md' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    await userEvent.click(screen.getByRole('button', { name: 'stack.yaml' }));

    expect(onOpenFile).toHaveBeenCalledWith('stack');
  });

  it('scrolls its own strip to a tab out of view, and nothing else', () => {
    const { notifyResize } = mockResizeObserver();
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(390);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      function rect(this: Element) {
        return this.hasAttribute('data-active')
          ? new DOMRect(900, 0, 110, 36)
          : new DOMRect(0, 0, 390, 36);
      },
    );
    render(
      <WorkbenchTabs locale="pt" activeFile="contact" onOpenFile={vi.fn()} />,
    );

    act(() => notifyResize());

    const strip = screen.getByRole('group', { name: 'Arquivos abertos' });
    expect(strip.scrollLeft).toBeGreaterThanOrEqual(900 + 110 - 390);
    expect(strip.parentElement?.scrollLeft).toBe(0);
  });
});
