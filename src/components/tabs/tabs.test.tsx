import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Tab, Tabs, TabTrigger } from './tabs';

describe('components/Tabs', () => {
  it('selects a tab named only by its file, not by the icon', async () => {
    const onSelect = vi.fn();
    render(
      <Tabs>
        <Tab active>
          <TabTrigger icon="markdown" onClick={onSelect}>
            sobre.md
          </TabTrigger>
        </Tab>
      </Tabs>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'sobre.md' }));

    expect(onSelect).toHaveBeenCalledOnce();
  });
});
