import { durations } from '@/constants/durations';
import type { Stage, StageMove, StageView } from './stage-motion.types';

/** Distance below which the progress lands on its target. */
const landingDistance = 0.0015;

/**
 * Progress of each stage: 0 is the hero, 1 the workbench.
 *
 * @example
 * stageProgress.workbench // 1
 */
export const stageProgress: Record<Stage, number> = {
  hero: 0,
  workbench: 1,
};

/**
 * Share of the distance left that following a scroll covers in
 * {@link followSpan} milliseconds: quick, as it only smooths the notches of the
 * wheel.
 */
const followShare = 0.35;

/** One frame of a 60 Hz screen, in milliseconds. */
const followSpan = 1000 / 60;

/**
 * Progress after following a scroll toward `target` for `elapsed`
 * milliseconds, landing exactly on it once close enough. The same time covers
 * the same way at any frame rate.
 *
 * @example
 * followTarget(0, 1, 1000 / 60) // 0.35
 * followTarget(0.999, 1, 1000 / 60) // 1
 */
export function followTarget(
  progress: number,
  target: number,
  elapsed: number,
) {
  const distance = target - progress;

  return Math.abs(distance) < landingDistance
    ? target
    : target - distance * (1 - followShare) ** (elapsed / followSpan);
}

/**
 * Progress of an animation from `from` to `target`, `elapsed` milliseconds
 * after its start: it eases in and out, and takes `durations.stageTrip` for the
 * whole way between the stages, proportionally less for a part of it.
 *
 * @example
 * tripProgress(0, 1, 600) // 0.5
 * tripProgress(0.5, 1, 600) // 1
 */
export function tripProgress(from: number, target: number, elapsed: number) {
  const distance = target - from;
  const share = elapsed / (durations.stageTrip * Math.abs(distance));

  // Also the way out for a trip of no distance, whose share is not a number.
  return share < 1
    ? from + distance * (0.5 - 0.5 * Math.cos(Math.PI * share))
    : target;
}

/** The move at rest on `progress`. */
export function restAt(progress: number): StageMove {
  return { progress, target: progress, movedAt: null, trip: null };
}

/**
 * The `move` turned into a trip to `target`, from where it is. One already
 * there, or on a trip there, goes on as it was.
 */
export function tripTo(move: StageMove, target: number): StageMove {
  const { progress } = move;

  return move.target === target && (move.trip || progress === target)
    ? move
    : { progress, target, movedAt: null, trip: { from: progress, elapsed: 0 } };
}

/**
 * The `move` following a scroll by `delta`, a share of the whole way, on from
 * the scroll before it.
 *
 * @remarks
 * A trip only gives way to a scroll against it, from the point it has reached.
 * One in its own direction, such as the momentum left from before a click, does
 * not touch it, or it would strand the page midway.
 */
export function scrollBy(move: StageMove, delta: number): StageMove {
  const { progress, trip } = move;

  if (trip && delta * (move.target - progress) >= 0) {
    return move;
  }

  const origin = trip ? progress : move.target;
  const target = Math.min(1, Math.max(0, origin + delta));

  return { ...move, target, trip: null };
}

/**
 * The move one frame later, at the time `now`, in milliseconds. A trip only
 * starts to count at its first frame, so a slow click costs it no distance.
 */
export function nextMove(move: StageMove, now: number): StageMove {
  const { progress, target, movedAt, trip } = move;
  const passed = movedAt === null ? null : now - movedAt;

  if (!trip) {
    return {
      ...move,
      movedAt: now,
      progress: followTarget(progress, target, passed ?? followSpan),
    };
  }

  const elapsed = trip.elapsed + (passed ?? 0);

  return {
    target,
    movedAt: now,
    trip: { ...trip, elapsed },
    progress: tripProgress(trip.from, target, elapsed),
  };
}

/**
 * What shows at `progress`: the stage past the middle is the current one, and
 * each layer stays visible until the other fully covers it.
 *
 * @example
 * stageView(0.6) // { stage: 'workbench', heroVisible: true, workbenchVisible: true }
 */
export function stageView(progress: number): StageView {
  return {
    stage: progress >= 0.5 ? 'workbench' : 'hero',
    heroVisible: progress <= 0.999,
    workbenchVisible: progress >= 0.001,
  };
}

/**
 * Whether both layers show at `progress`, not one stage at rest.
 *
 * @example
 * isMidway(0.3) // true
 * isMidway(1) // false
 */
export function isMidway(progress: number) {
  const view = stageView(progress);

  return view.heroVisible && view.workbenchVisible;
}
