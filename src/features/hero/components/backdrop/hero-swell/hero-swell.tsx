import { useRef } from 'react';
import { useSwell } from './hooks/use-swell';

type HeroSwellProps = {
  paused: boolean;
};

/**
 * The night swell behind the hero: three crests of coarse grain on true black,
 * drifting slowly. Decorative. It fills its parent and keeps clear of the
 * elements marked `data-quiet` there, so the text always reads on pure black.
 * It holds still while `paused`.
 */
export function HeroSwell({ paused }: HeroSwellProps) {
  const host = useRef<HTMLDivElement>(null);
  const state = useSwell(host, paused);

  return (
    <div
      ref={host}
      aria-hidden
      data-state={state}
      className="sand-canvas hero-swell"
    />
  );
}
