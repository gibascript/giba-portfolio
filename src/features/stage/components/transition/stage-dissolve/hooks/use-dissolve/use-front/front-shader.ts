import {
  dissolveFront,
  frontReach,
  frontWeights,
} from '@/features/stage/utils/dissolve-front';
import type { SandScene } from '@/hooks/use-sand-canvas';
import { startMoment } from '@/utils/sand-clock';
import { sandShader } from '@/utils/sand-shader';

/**
 * A wind from the bottom right corner blows a front of sand across the screen.
 * Around the line of the front every grain is opaque, and hides where the
 * layers are clipped; past an uneven edge, long tongues in the direction of the
 * wind, only loose specks fly over the page.
 *
 * @remarks
 * `front` is where the line is and `along` where a grain is, both from 0 at the
 * bottom right corner to 1 at the top left one. `progress` moves the wind, so
 * the sand travels with the scroll. The specks add their light to the page
 * instead of covering it, hence their alpha.
 */
const frontShader = `${sandShader}
uniform float progress;
uniform float front;

const vec2 weights = vec2(${frontWeights.x}, ${frontWeights.y});
const float reach = ${frontReach};

float cloud(vec2 at) {
  ivec2 id = ivec2(floor(at));
  vec2 f = fract(at);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(random(id, 77).x, random(id + ivec2(1, 0), 77).x, f.x),
    mix(random(id + ivec2(0, 1), 77).x, random(id + ivec2(1, 1), 77).x, f.x),
    f.y);
}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec2 at = vec2(gl_FragCoord.x * grain, size.y - gl_FragCoord.y * grain);
  vec2 from = size - at;
  float along = dot(from / size, weights);

  vec2 wind = normalize(weights / size);
  vec2 blown = vec2(dot(from, vec2(-wind.y, wind.x)), dot(from, wind) - progress * 900.0);
  float tongues = 0.65 * cloud(blown / vec2(46.0, 260.0) + vec2(0.0, time * 0.03))
    + 0.35 * cloud(blown / vec2(15.0, 110.0));
  float edge = 0.62 * (tongues * 2.0 - 1.0) + 0.38 * (random(id, 5).x * 2.0 - 1.0);
  float ahead = along + edge * reach - front;

  if (abs(ahead) < reach) {
    float fresh = (ahead + reach) / (2.0 * reach);
    float light = 0.75 * smoothstep(0.35, 1.0, fresh) + 0.10;
    light *= (0.45 + 0.75 * tongues) * smoothstep(0.0, 0.3, fresh);
    color = vec4(sand(light, id), 1.0);
    return;
  }

  float haze = ahead > 0.0
    ? 0.16 * exp(-(ahead - reach) / 0.05) + 0.018 * exp(-(ahead - reach) / 0.13)
    : 0.03 * exp((ahead + reach) / 0.03);
  float flight = (progress * 720.0 + time * 14.0) / grain;
  ivec2 speck = ivec2(vec2(id) - vec2(-wind.x, wind.y) * flight);
  vec3 ink = spray(haze * (0.3 + 1.2 * tongues), speck, 900);
  color = vec4(ink, max(ink.r, max(ink.g, ink.b)));
}`;

/** The front of sand between the hero and the workbench, over the page. */
export const frontScene: SandScene = {
  fragmentShader: frontShader,
  transparent: true,
  still: { time: startMoment, progress: 0, front: dissolveFront(0) },
};
