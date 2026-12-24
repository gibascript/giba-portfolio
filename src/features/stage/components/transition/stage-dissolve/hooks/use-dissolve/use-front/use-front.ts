import { useRef, useState, type RefObject } from 'react';
import { isMidway } from '@/context/workbench/utils/stage-motion';
import { dissolveFront } from '@/features/stage/utils/dissolve-front';
import { useSandCanvas } from '@/hooks/use-sand-canvas';
import { startMoment } from '@/utils/sand-clock';
import { frontScene } from './front-shader';
import { styleStage } from './style-stage';

/**
 * The front of sand: whether it has a canvas to draw on (`live`), `show`, which
 * brings it to a progress, `twinkle`, which redraws it at another moment,
 * `prepare`, which opens the canvas ahead if the page rests on the hero (and
 * returns how to cancel), and `close`, which gives the stage its slide back.
 */
export type Front = {
  live: boolean;
  show: (progress: number) => void;
  twinkle: (moment: number) => void;
  prepare: () => (() => void) | undefined;
  close: () => void;
};

/**
 * Draws the front of sand inside `host` and styles the stage `root` for it.
 * Both are done here, not by React, so that they never show a frame apart.
 */
export function useFront(
  host: RefObject<HTMLElement | null>,
  root: HTMLElement,
): Front {
  const [live, setLive] = useState(false);
  const front = useRef({ live: false, progress: 0, moment: startMoment });

  const change = (next: Partial<typeof front.current>) => {
    Object.assign(front.current, next);
    styleStage(root, front.current.progress, front.current.live);
  };
  const canvas = useSandCanvas(host, frontScene, (state) => {
    change({ live: state === 'live' });
    setLive(state === 'live');
  });
  const draw = () => {
    const { moment: time, progress } = front.current;
    canvas.draw({ time, progress, front: dissolveFront(progress) });
  };

  return {
    live,
    show: (progress) => {
      change({ progress });

      if (isMidway(progress)) {
        canvas.open();
        draw();
      }
    },
    twinkle: (moment) => {
      front.current.moment = moment;
      draw();
    },
    prepare: () =>
      front.current.progress === 0 ? canvas.openSoon() : undefined,
    close: canvas.close,
  };
}
