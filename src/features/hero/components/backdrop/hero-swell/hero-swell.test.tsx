import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockMatchMedia } from '@/test/match-media';
import { mockResizeObserver } from '@/test/resize-observer';
import { mockWebGl } from '@/test/web-gl';
import { HeroSwell } from './hero-swell';

function renderSwell(paused = false) {
  const view = render(<HeroSwell paused={paused} />);
  const host = view.container.firstElementChild!;

  return {
    ...view,
    host,
    canvas: () => host.querySelector('canvas')!,
    setPaused: (next: boolean) => view.rerender(<HeroSwell paused={next} />),
  };
}

function wait(milliseconds: number) {
  act(() => vi.advanceTimersByTime(milliseconds));
}

function setDocumentHidden(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
}

describe('HeroSwell', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('is hidden from screen readers', () => {
    const { host } = renderSwell();

    expect(host).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the fallback without WebGL', () => {
    const { host } = renderSwell();
    wait(100);

    expect(host).toHaveAttribute('data-state', 'missing');
  });

  it('shows the fallback, for good, on a software renderer', () => {
    const webGl = mockWebGl(true, 'Google SwiftShader');
    const { host, canvas } = renderSwell();
    wait(1000);

    expect(host).toHaveAttribute('data-state', 'missing');
    expect(webGl.framesDrawn()).toBe(0);
    expect(webGl.contextsOpen()).toBe(0);

    // The browser reports the release as a loss: the page must not undo it.
    let askedBack = true;
    act(() => {
      askedBack = webGl.loseContext(canvas());
    });

    expect(askedBack).toBe(false);
    expect(host).toHaveAttribute('data-state', 'missing');
  });

  it('moves at about 20 frames per second', () => {
    const webGl = mockWebGl(true);
    const { host } = renderSwell();
    wait(100);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(host).toHaveAttribute('data-state', 'live');
    expect(webGl.framesDrawn() - before).toBeGreaterThanOrEqual(15);
    expect(webGl.framesDrawn() - before).toBeLessThanOrEqual(20);
  });

  it('holds still while paused, and goes on afterwards', () => {
    const webGl = mockWebGl(true);
    const { setPaused } = renderSwell();
    wait(500);
    setPaused(true);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.framesDrawn()).toBe(before);

    setPaused(false);
    wait(1000);

    expect(webGl.framesDrawn()).toBeGreaterThan(before + 10);
  });

  it('opens no WebGL context until the hero is first shown', () => {
    const webGl = mockWebGl(true);
    const { host, setPaused } = renderSwell(true);
    wait(1000);

    expect(webGl.contextsOpen()).toBe(0);

    setPaused(false);
    wait(1000);

    expect(host).toHaveAttribute('data-state', 'live');
    expect(webGl.contextsOpen()).toBe(1);
  });

  it('holds still while the page is hidden', () => {
    const webGl = mockWebGl(true);
    renderSwell();
    wait(500);
    setDocumentHidden(true);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.framesDrawn()).toBe(before);

    setDocumentHidden(false);
    wait(1000);

    expect(webGl.framesDrawn()).toBeGreaterThan(before);
  });

  it('shows one frame with reduced motion, following the preference', () => {
    const webGl = mockWebGl(true);
    const media = mockMatchMedia(true);
    const { host } = renderSwell();
    wait(1000);

    expect(host).toHaveAttribute('data-state', 'live');
    expect(webGl.framesDrawn()).toBe(1);

    // The double answers every query alike: the pixel ratio also redraws once.
    act(() => media.setMatches(false));
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.framesDrawn()).toBeGreaterThan(before + 10);
  });

  it('redraws a still frame when the layout changes', () => {
    const webGl = mockWebGl(true);
    const { notifyResize } = mockResizeObserver();
    const { setPaused } = renderSwell();
    wait(100);
    setPaused(true);
    const before = webGl.framesDrawn();

    // Observers first report the size they found, already painted.
    act(notifyResize);
    expect(webGl.framesDrawn()).toBe(before);

    act(notifyResize);
    expect(webGl.framesDrawn()).toBe(before + 1);
  });

  it('falls back while the WebGL context is lost, and recovers it', () => {
    const webGl = mockWebGl(true);
    const { host, canvas } = renderSwell();
    wait(100);
    let askedBack = false;
    act(() => {
      askedBack = webGl.loseContext(canvas());
    });
    const before = webGl.framesDrawn();
    wait(1000);

    expect(askedBack).toBe(true);
    expect(host).toHaveAttribute('data-state', 'missing');
    expect(webGl.framesDrawn()).toBe(before);

    act(() => {
      webGl.restoreContext(canvas());
    });
    wait(1000);

    expect(host).toHaveAttribute('data-state', 'live');
    expect(webGl.framesDrawn()).toBeGreaterThan(before + 10);
  });

  it('opens a single context in Strict Mode, and releases it', () => {
    const webGl = mockWebGl(true);
    const view = render(<HeroSwell paused={false} />, { wrapper: StrictMode });
    wait(100);

    expect(webGl.contextsOpen()).toBe(1);

    view.unmount();
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.contextsOpen()).toBe(0);
    expect(webGl.framesDrawn()).toBe(before);
  });
});
