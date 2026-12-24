import { useRef } from 'react';
import { useDissolve } from './hooks/use-dissolve';

type StageDissolveProps = {
  root: HTMLElement;
  midway: boolean;
  followStage: (follower: (progress: number) => void) => () => void;
};

/**
 * The front of blown sand that crosses the screen between the hero and the
 * workbench, over both layers of the stage `root`. Decorative. It follows the
 * transition through `followStage`, and twinkles while stopped `midway`.
 * Without WebGL, or with reduced motion, it leaves the stage as it is.
 */
export function StageDissolve(props: StageDissolveProps) {
  const host = useRef<HTMLDivElement>(null);
  useDissolve(host, props);

  return <div ref={host} aria-hidden className="sand-canvas stage-dissolve" />;
}
