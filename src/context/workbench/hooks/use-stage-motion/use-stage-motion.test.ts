import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Stage } from '@/context/workbench/utils/stage-motion';
import { mockMatchMedia } from '@/test/match-media';
import { useStageMotion } from './use-stage-motion';

function renderStage(initialStage: Stage = 'hero') {
  const root = document.createElement('div');
  const hook = renderHook(() => useStageMotion(initialStage));
  act(() => hook.result.current.setStageRoot(root));

  return { ...hook, root };
}

describe('useStageMotion', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('starts on the hero, with only the hero visible', () => {
    mockMatchMedia(false);
    const { result } = renderStage();

    expect(result.current.stage).toBe('hero');
    expect(result.current.heroVisible).toBe(true);
    expect(result.current.workbenchVisible).toBe(false);
  });

  it('animates to the workbench through the stage root variable', () => {
    mockMatchMedia(false);
    const { result, root } = renderStage();

    act(() => result.current.showStage('workbench'));
    act(() => vi.advanceTimersByTime(100));

    const midway = Number(root.style.getPropertyValue('--stage-progress'));
    expect(midway).toBeGreaterThan(0);
    expect(midway).toBeLessThan(1);
    expect(result.current.workbenchVisible).toBe(true);

    act(() => vi.advanceTimersByTime(2000));

    expect(root.style.getPropertyValue('--stage-progress')).toBe('1');
    expect(result.current.stage).toBe('workbench');
    expect(result.current.heroVisible).toBe(false);
  });

  it('takes 1.2 seconds to a stage', () => {
    mockMatchMedia(false);
    const { result, root } = renderStage();

    act(() => result.current.showStage('workbench'));
    act(() => vi.advanceTimersByTime(1100));

    expect(root.style.getPropertyValue('--stage-progress')).not.toBe('1');

    act(() => vi.advanceTimersByTime(150));

    expect(root.style.getPropertyValue('--stage-progress')).toBe('1');
  });

  it.each([
    { from: 'hero', to: 'workbench', end: '1', delta: 0.1 },
    { from: 'workbench', to: 'hero', end: '0', delta: -0.1 },
  ] as const)(
    'reaches the $to in 1.2 seconds, scrolled the same way',
    ({ from, to, end, delta }) => {
      mockMatchMedia(false);
      const { result, root } = renderStage(from);
      const progress = () => root.style.getPropertyValue('--stage-progress');

      act(() => result.current.showStage(to));
      for (let scrolls = 0; scrolls < 11; scrolls += 1) {
        act(() => result.current.moveStageBy(delta));
        act(() => vi.advanceTimersByTime(100));
      }

      expect(progress()).not.toBe(end);

      act(() => vi.advanceTimersByTime(150));

      expect(progress()).toBe(end);
      expect(result.current.stage).toBe(to);
    },
  );

  it('stops where a scroll against an animation takes over', () => {
    mockMatchMedia(false);
    const { result, root } = renderStage();
    const progress = () =>
      Number(root.style.getPropertyValue('--stage-progress'));

    act(() => result.current.showStage('workbench'));
    act(() => vi.advanceTimersByTime(500));
    const reached = progress();
    act(() => result.current.moveStageBy(-0.1));
    act(() => vi.advanceTimersByTime(3000));

    expect(progress()).toBeCloseTo(reached - 0.1);
  });

  it('tells its followers every progress it paints, until they leave', () => {
    mockMatchMedia(false);
    const { result } = renderStage();
    const seen: number[] = [];
    const leave = result.current.followStage((progress) => seen.push(progress));

    expect(seen).toEqual([0]);

    act(() => result.current.moveStageBy(0.4));
    act(() => vi.advanceTimersByTime(1000));

    expect(seen.length).toBeGreaterThan(5);
    expect(seen.at(-1)).toBeCloseTo(0.4);

    const count = seen.length;
    leave();
    act(() => result.current.moveStageBy(0.4));
    act(() => vi.advanceTimersByTime(1000));

    expect(seen).toHaveLength(count);
  });

  it('stays wherever scrolling stops, however short the scroll', () => {
    mockMatchMedia(false);
    const { result, root } = renderStage();

    act(() => result.current.moveStageBy(0.2));
    act(() => vi.advanceTimersByTime(3000));

    expect(result.current.stageTarget()).toBeCloseTo(0.2);
    expect(Number(root.style.getPropertyValue('--stage-progress'))).toBeCloseTo(
      0.2,
    );
    expect(result.current.stage).toBe('hero');
    expect(result.current.workbenchVisible).toBe(true);

    act(() => result.current.moveStageBy(0.4));
    act(() => vi.advanceTimersByTime(3000));

    expect(result.current.stageTarget()).toBeCloseTo(0.6);
    expect(result.current.stage).toBe('workbench');
  });

  it('never scrolls past either end', () => {
    mockMatchMedia(false);
    const { result } = renderStage();

    act(() => result.current.moveStageBy(-0.5));
    expect(result.current.stageTarget()).toBe(0);

    act(() => result.current.moveStageBy(3));
    expect(result.current.stageTarget()).toBe(1);
  });

  it('jumps straight to a stage with reduced motion', () => {
    mockMatchMedia(true);
    const { result, root } = renderStage();

    act(() => result.current.moveStageBy(0.01));

    expect(result.current.stage).toBe('workbench');
    expect(root.style.getPropertyValue('--stage-progress')).toBe('1');
  });
});
