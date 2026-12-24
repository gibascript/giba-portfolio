import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useWorkbenchContext } from '@/context/workbench/use-workbench-context';
import { mockMatchMedia } from '@/test/match-media';
import { renderWithProviders } from '@/test/render-with-providers';
import Stage from './stage';

function HeroScreen() {
  const workbench = useWorkbenchContext();

  return (
    <button type="button" onClick={() => workbench.showStage('workbench')}>
      Abrir workbench
    </button>
  );
}

function WorkbenchScreen() {
  const workbench = useWorkbenchContext();

  return (
    <>
      <button type="button" onClick={() => workbench.showStage('hero')}>
        Início
      </button>
      <main tabIndex={-1} />
    </>
  );
}

function renderStage() {
  renderWithProviders(
    <Stage heroScreen={<HeroScreen />} workbenchScreen={<WorkbenchScreen />} />,
  );

  return {
    open: screen.getByRole('button', { name: 'Abrir workbench' }),
    home: screen.getByRole('button', { name: 'Início' }),
  };
}

describe('Stage', () => {
  it('starts on the hero, with the workbench inert', () => {
    const { open, home } = renderStage();

    expect(open.closest('[inert]')).toBeNull();
    expect(home.closest('[inert]')).not.toBeNull();
  });

  it('swaps the inert screen, moving focus to the one shown', async () => {
    mockMatchMedia(true);
    const { open, home } = renderStage();

    await userEvent.click(open);

    expect(open.closest('[inert]')).not.toBeNull();
    expect(home.closest('[inert]')).toBeNull();
    expect(screen.getByRole('main')).toHaveFocus();

    await userEvent.click(home);

    expect(open.parentElement).toHaveFocus();
  });

  it('follows a swipe through the render that shows both screens', () => {
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const { open } = renderStage();
    const root = open.parentElement!.parentElement!;
    const progress = () =>
      Number(root.style.getPropertyValue('--stage-progress'));

    fireEvent.touchStart(open, { touches: [{ clientY: 500 }] });
    [440, 380, 320].forEach((clientY) => {
      const before = progress();
      fireEvent.touchMove(open, { touches: [{ clientY }] });
      act(() => vi.advanceTimersByTime(100));

      expect(progress()).toBeGreaterThan(before);
    });
    act(() => vi.advanceTimersByTime(1000));

    expect(progress()).toBeCloseTo(0.3);
  });

  it('keeps a scroll the same way from the content during a trip', () => {
    vi.useFakeTimers();
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(600);
    const { open, home } = renderStage();

    fireEvent.click(open);

    // `false` means the event was consumed.
    expect(fireEvent.wheel(open, { deltaY: 40 })).toBe(false);
    act(() => vi.advanceTimersByTime(300));
    expect(fireEvent.wheel(open, { deltaY: 40 })).toBe(false);
    act(() => vi.advanceTimersByTime(1000));

    expect(open.closest('[inert]')).not.toBeNull();
    expect(fireEvent.wheel(home, { deltaY: 40 })).toBe(true);
  });

  it('focuses the editor of a page that opens on the workbench', () => {
    window.history.replaceState(null, '', '/#/contact');

    renderStage();

    expect(screen.getByRole('main')).toHaveFocus();
  });
});
