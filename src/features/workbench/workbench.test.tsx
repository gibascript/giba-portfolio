import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  workbenchFileIds,
  workbenchFiles,
  type WorkbenchFileId,
} from '@/constants/workbench-files';
import { mockMatchMedia } from '@/test/match-media';
import { mockReelLayout } from '@/test/reel-layout';
import { renderWithProviders } from '@/test/render-with-providers';
import { mockResizeObserver } from '@/test/resize-observer';
import Workbench from './workbench';

const files = Object.fromEntries(
  workbenchFileIds.map((id) => [
    id,
    () => <h2>{workbenchFiles[id].title.pt}</h2>,
  ]),
) as Record<WorkbenchFileId, () => React.JSX.Element>;

/** Opens the page at `hash`, each file 1000px tall in a 600px reel. */
function renderAt(hash: string) {
  window.history.replaceState(null, '', `/${hash}`);
  const { notifyResize } = mockResizeObserver();
  const reel = mockReelLayout({ reelHeight: 600, chapterHeight: 1000 });
  renderWithProviders(<Workbench files={files} />);

  return {
    ...reel,
    notifyResize: () => act(notifyResize),
    scrollReel: (top: number) => {
      act(() => {
        reel.scrollReel(top);
        vi.advanceTimersByTime(20);
      });
    },
  };
}

function explorer() {
  return within(screen.getByRole('navigation', { name: 'Explorer' }));
}

function openFromExplorer(name: string) {
  fireEvent.click(explorer().getByRole('button', { name }));
}

/** The active file, checked to be the same all over the chrome. */
function activeFile() {
  const tabs = within(screen.getByRole('group', { name: 'Arquivos abertos' }));
  const name = explorer().getByRole('button', { current: 'page' }).textContent;

  expect(tabs.getByRole('button', { current: 'page' })).toHaveTextContent(name);
  expect(screen.getByRole('banner')).toHaveTextContent(`${name} — portfolio`);

  return name;
}

describe('Workbench', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['requestAnimationFrame', 'cancelAnimationFrame'],
    });
  });

  it('stacks every file in explorer order', () => {
    renderAt('');

    expect(
      within(screen.getByRole('main'))
        .getAllByRole('heading')
        .map((heading) => heading.textContent),
    ).toEqual(workbenchFileIds.map((id) => workbenchFiles[id].title.pt));
  });

  it('follows the scroll with the active file, renaming the history entry', () => {
    const { scrollReel } = renderAt('#/about');
    const entries = window.history.length;

    scrollReel(699);
    expect(activeFile()).toBe('sobre.md');

    scrollReel(700);
    expect(activeFile()).toBe('experiencia.ts');
    expect(window.location.hash).toBe('#/experience');
    expect(window.history.length).toBe(entries);
  });

  describe('jumping to a file', () => {
    it('activates it at once and ignores the files passed over', () => {
      const { scrollReel, scrollsTo } = renderAt('#/about');
      const entries = window.history.length;

      openFromExplorer('stack.yaml');
      expect(scrollsTo()).toBe(4000);

      for (const top of [500, 1500, 2500, 3999]) {
        scrollReel(top);
        expect(activeFile()).toBe('stack.yaml');
        expect(window.location.hash).toBe('#/stack');
      }
      expect(window.history.length).toBe(entries + 1);

      scrollReel(4000);
      scrollReel(5000);
      expect(activeFile()).toBe('formacao.md');
    });

    it.each([
      ['the wheel', () => fireEvent.wheel(reel(), { deltaY: 40 })],
      ['a touch', () => fireEvent.touchStart(reel())],
      ['a scrolling key', () => fireEvent.keyDown(reel(), { key: 'PageDown' })],
    ])('stops where the visitor takes over with %s', (_name, takeOver) => {
      const { scrollReel } = renderAt('#/about');

      openFromExplorer('contato.sh');
      scrollReel(2100);
      takeOver();

      expect(activeFile()).toBe('projetos.tsx');
      expect(window.location.hash).toBe('#/projects');
    });

    it('is not stopped by a sideways wheel or another key', () => {
      const { scrollReel } = renderAt('#/about');

      openFromExplorer('contato.sh');
      scrollReel(2100);
      fireEvent.wheel(reel(), { deltaX: 40 });
      fireEvent.keyDown(reel(), { key: 'Shift' });

      expect(activeFile()).toBe('contato.sh');
    });

    it('gives the scroll back when the jump dies on the way', () => {
      const { scrollReel } = renderAt('#/about');

      openFromExplorer('contato.sh');
      scrollReel(2100);
      act(() => vi.advanceTimersByTime(1000));

      expect(activeFile()).toBe('projetos.tsx');
    });

    it('is over at once when the file is already there', () => {
      const { scrollReel } = renderAt('#/about');

      openFromExplorer('sobre.md');
      act(() => vi.advanceTimersByTime(20));
      scrollReel(1000);

      expect(activeFile()).toBe('experiencia.ts');
    });

    it('takes the last of two jumps', () => {
      const { scrollReel, scrollsTo } = renderAt('#/about');

      openFromExplorer('contato.sh');
      scrollReel(3000);
      openFromExplorer('experiencia.ts');
      expect(scrollsTo()).toBe(1000);

      scrollReel(2000);
      expect(activeFile()).toBe('experiencia.ts');
      scrollReel(1000);
      expect(activeFile()).toBe('experiencia.ts');
    });

    it('goes to the neighbors of the pager used, not of the active file', () => {
      renderAt('#/about');

      const pager = screen.getByRole('group', {
        name: 'Arquivos vizinhos de stack.yaml',
      });
      fireEvent.click(
        within(pager).getByRole('button', {
          name: 'Próximo arquivo: formacao.md',
        }),
      );

      expect(activeFile()).toBe('formacao.md');
    });

    it('does not animate with reduced motion', () => {
      mockMatchMedia(true);
      const { scrollsTo } = renderAt('#/about');

      openFromExplorer('stack.yaml');

      expect(scrollsTo()).toBeNull();
      expect(reel().scrollTop).toBe(4000);
    });
  });

  it('opens a link straight on its file, without a history entry', () => {
    const entries = window.history.length;
    const { scrollsTo } = renderAt('#/contact');

    expect(reel().scrollTop).toBe(7000);
    expect(scrollsTo()).toBeNull();
    expect(activeFile()).toBe('contato.sh');
    expect(window.history.length).toBe(entries);
  });

  it('scrolls back through the history without adding to it', async () => {
    const { scrollReel, scrollsTo } = renderAt('#/about');
    openFromExplorer('stack.yaml');
    scrollReel(4000);
    openFromExplorer('contato.sh');
    scrollReel(7000);
    const entries = window.history.length;

    window.history.back();
    await waitFor(() => expect(scrollsTo()).toBe(4000));
    scrollReel(5500);
    scrollReel(4000);

    expect(activeFile()).toBe('stack.yaml');
    expect(window.location.hash).toBe('#/stack');
    expect(window.history.length).toBe(entries);
  });

  it('keeps the place when the content changes height, as with a new locale', () => {
    const { scrollReel, setLayout, notifyResize } = renderAt('#/about');
    scrollReel(4200);
    expect(activeFile()).toBe('stack.yaml');

    setLayout({ reelHeight: 600, chapterHeight: 1500 });
    notifyResize();

    expect(activeFile()).toBe('stack.yaml');
    expect(reel().scrollTop).toBe(4 * 1500 + 450);
  });

  it('keeps the place even if a scroll event comes before the resize', () => {
    const { scrollReel, setLayout, notifyResize } = renderAt('#/contact');

    setLayout({ reelHeight: 600, chapterHeight: 900 });
    scrollReel(6999);
    notifyResize();

    expect(activeFile()).toBe('contato.sh');
    expect(reel().scrollTop).toBe(7 * 900);
  });
});

function reel() {
  return screen.getByRole('main');
}
