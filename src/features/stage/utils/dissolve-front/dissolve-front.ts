/**
 * How much each axis counts in the way of the front, from 0 at the bottom right
 * corner to 1 at the top left one: the higher `y`, the flatter its line.
 */
export const frontWeights = { x: 0.4, y: 0.6 };

/** Half the breadth of the opaque sand around the front, in that same scale. */
export const frontReach = 0.085;

/** How far off the screen the front rests: enough to take its specks along. */
const offScreen = 0.18;

/**
 * Where the front is at a transition progress: before 0 at the start and past 1
 * at the end, when it leaves the screen untouched.
 *
 * @example
 * dissolveFront(0.5) // 0.5
 */
export function dissolveFront(progress: number) {
  return progress * (1 + 2 * offScreen) - offScreen;
}

/** A length of `share` of the box, as a CSS percentage. */
function percent(share: number) {
  return `${(share * 100).toFixed(3)}%`;
}

/**
 * The two sides of the line of the front, as CSS `clip-path` shapes: `behind`
 * for the workbench and `ahead` for the hero. Each is a triangle on its corner
 * of the screen, whose far side is the line. A click lands only on the layer
 * that shows at that point.
 */
export function dissolveClips(front: number) {
  const behind = Math.max(0, front);
  const ahead = Math.max(0, 1 - front);
  const { x, y } = frontWeights;

  return {
    behind: `polygon(100% 100%, 100% ${percent(1 - behind / y)}, ${percent(1 - behind / x)} 100%)`,
    ahead: `polygon(0% 0%, ${percent(ahead / x)} 0%, 0% ${percent(ahead / y)})`,
  };
}
