import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkbenchPager } from './workbench-pager';

describe('WorkbenchPager', () => {
  it('opens the neighbors of its own file, wrapping at the ends', async () => {
    const onOpenFile = vi.fn();
    render(
      <WorkbenchPager
        locale="pt"
        file="about"
        active={false}
        shortcutsEnabled
        onOpenFile={onOpenFile}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Arquivo anterior: contato.sh' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Próximo arquivo: experiencia.ts' }),
    );

    expect(onOpenFile.mock.calls).toEqual([['contact'], ['experience']]);
  });

  it.each([
    { active: true, keys: ']' },
    { active: false, keys: null },
  ])('announces the keys only when active: $active', ({ active, keys }) => {
    render(
      <WorkbenchPager
        locale="en"
        file="stack"
        active={active}
        shortcutsEnabled
        onOpenFile={vi.fn()}
      />,
    );

    expect(
      screen
        .getByRole('button', { name: 'Next file: education.md' })
        .getAttribute('aria-keyshortcuts'),
    ).toBe(keys);
  });
});
