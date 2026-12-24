import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isMidway } from '@/context/workbench/utils/stage-motion';
import { mockMatchMedia } from '@/test/match-media';
import { mockWebGl } from '@/test/web-gl';
import { StageDissolve } from './stage-dissolve';

/** Renders the dissolve on a stage that rests at `progress`. */
function renderDissolve(progress = 0) {
  const root = document.createElement('div');
  const followers = new Set<(progress: number) => void>();
  let current = progress;
  const followStage = (follower: (progress: number) => void) => {
    followers.add(follower);
    follower(current);

    return () => {
      followers.delete(follower);
    };
  };
  const view = (midway: boolean) => (
    <StageDissolve root={root} midway={midway} followStage={followStage} />
  );
  const { rerender, unmount } = render(view(false), {
    container: document.body.appendChild(root),
  });

  return {
    root,
    unmount,
    canvas: () => root.querySelector('canvas')!,
    dissolving: () => root.hasAttribute('data-dissolve'),
    moveTo: (next: number) => {
      current = next;
      act(() => followers.forEach((follower) => follower(next)));
      rerender(view(isMidway(next)));
    },
  };
}

function wait(milliseconds: number) {
  act(() => vi.advanceTimersByTime(milliseconds));
}

function setDocumentHidden(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
}

describe('StageDissolve', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('draws in step with the stage, in both directions', () => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);

    [0.2, 0.4, 0.3, 0.1].forEach((progress) => {
      const before = webGl.framesDrawn();
      stage.moveTo(progress);

      expect(webGl.framesDrawn()).toBe(before + 1);
      expect(stage.dissolving()).toBe(true);
    });
  });

  it.each([0, 0.0005, 0.9995, 1])('leaves the stage alone at %d', (end) => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    stage.moveTo(end);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(stage.dissolving()).toBe(false);
    expect(webGl.framesDrawn()).toBe(before);
  });

  it('twinkles at about 20 frames per second where it stops', () => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.framesDrawn() - before).toBeGreaterThanOrEqual(15);
    expect(webGl.framesDrawn() - before).toBeLessThanOrEqual(20);
  });

  it('holds still while the page is hidden', () => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    setDocumentHidden(true);
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.framesDrawn()).toBe(before);
  });

  it('opens ahead on the hero, and on the workbench once it leaves', () => {
    const webGl = mockWebGl(true);
    const hero = renderDissolve(0);
    wait(100);

    expect(webGl.contextsOpen()).toBe(1);

    hero.unmount();
    const workbench = renderDissolve(1);
    wait(1000);

    expect(webGl.contextsOpen()).toBe(0);

    workbench.moveTo(0.95);

    expect(webGl.contextsOpen()).toBe(1);
    expect(workbench.dissolving()).toBe(true);
  });

  it('leaves the slide in place without WebGL', () => {
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    wait(100);

    expect(stage.dissolving()).toBe(false);
  });

  it('leaves the slide in place on a software renderer', () => {
    const webGl = mockWebGl(true, 'Google SwiftShader');
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    wait(1000);

    expect(stage.dissolving()).toBe(false);
    expect(webGl.framesDrawn()).toBe(0);
    expect(webGl.contextsOpen()).toBe(0);
  });

  it('gives the slide back while the context is lost, then recovers', () => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    act(() => {
      webGl.loseContext(stage.canvas());
    });
    const before = webGl.framesDrawn();
    wait(1000);

    expect(stage.dissolving()).toBe(false);
    expect(webGl.framesDrawn()).toBe(before);

    act(() => {
      webGl.restoreContext(stage.canvas());
    });
    wait(1000);

    expect(stage.dissolving()).toBe(true);
    expect(webGl.framesDrawn()).toBeGreaterThan(before + 10);
  });

  it('has no canvas with reduced motion, following the preference', () => {
    const webGl = mockWebGl(true);
    const media = mockMatchMedia(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);

    expect(webGl.contextsOpen()).toBe(0);
    expect(stage.dissolving()).toBe(false);

    act(() => media.setMatches(false));
    expect(stage.dissolving()).toBe(true);

    act(() => media.setMatches(true));
    expect(stage.dissolving()).toBe(false);
    expect(webGl.contextsOpen()).toBe(0);
  });

  it('releases its context and its frames on unmount', () => {
    const webGl = mockWebGl(true);
    const stage = renderDissolve();
    wait(100);
    stage.moveTo(0.5);
    stage.unmount();
    const before = webGl.framesDrawn();
    wait(1000);

    expect(webGl.contextsOpen()).toBe(0);
    expect(webGl.framesDrawn()).toBe(before);
  });
});
