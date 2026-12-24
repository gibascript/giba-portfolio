import { shorelinePoints } from '@/features/hero/utils/shoreline';
import { sandShader } from '@/utils/sand-shader';

/** Quiet boxes the fragment shader takes. */
export const maxQuietBoxes = 12;

/**
 * Three swells, the nearest first. Each grain belongs to the first one whose
 * crest is above it and takes its light, strongest at the crest. Above the last
 * crest, specks of spray drift up.
 *
 * @remarks
 * Lengths are CSS pixels from the top left, and `wide` is 1 while the hero
 * shows its two columns, 0 when they stack. The crests bend to stay below the
 * `shore`, a line under the text; light and spray are zero on the `quiet` boxes
 * and around them, whatever the shape does.
 */
export const swellShader = `${sandShader}
uniform float wide;
uniform vec4 quiet[${maxQuietBoxes}];
uniform float shore[${shorelinePoints}];

float bell(float x) {
  return exp(-x * x);
}

float smoothMax(float a, float b, float reach) {
  float near = max(reach - abs(a - b), 0.0);
  return max(a, b) + near * near / (4.0 * reach);
}

float shoreAt(float x) {
  float at = clamp(x / size.x, 0.0, 1.0) * ${(shorelinePoints - 1).toFixed(1)};
  int from = min(int(at), ${shorelinePoints - 2});
  return mix(shore[from], shore[from + 1], at - float(from));
}

float crest(float x, float layer) {
  float off = x / size.x - mix(1.04 - 0.1 * layer, 0.675 - 0.022 * layer, wide);
  off -= 0.01 * sin(time * 0.11 + layer * 2.0);
  float side = off < 0.0 ? 0.215 - 0.012 * layer : 0.24 - 0.035 * layer;
  float rise = mix(0.13, 0.15, wide) + layer * mix(0.1, 0.16, wide);
  float base = mix(0.97, 0.985, wide) - layer * 0.04 + 0.06 * max(off, 0.0);
  float y = (base - bell(off / mix(0.36, side, wide)) * rise) * size.y;
  y += (6.0 + 3.0 * layer) * sin(x * 0.0085 - time * (0.21 - 0.04 * layer) + layer * 1.9);
  y += 4.0 * sin(x * 0.021 + time * 0.17 + layer);
  float below = shoreAt(x) + (2.0 - layer) * mix(26.0, 40.0, wide);
  return smoothMax(y, below, mix(70.0, 160.0, wide));
}

void main() {
  ivec2 id = ivec2(gl_FragCoord.xy);
  vec2 at = vec2(gl_FragCoord.x * grain, size.y - gl_FragCoord.y * grain);

  float hush = 1.0;
  float calm = 1.0;
  for (int i = 0; i < ${maxQuietBoxes}; i++) {
    vec2 gap = max(max(quiet[i].xy - at, at - quiet[i].zw), 0.0);
    float away = length(gap);
    hush *= smoothstep(8.0, 28.0, away);
    calm *= smoothstep(mix(14.0, 34.0, wide), mix(60.0, 90.0, wide), away);
  }

  float glow = bell((at.x / size.x - mix(1.0, 0.7, wide)) / mix(0.5, 0.36, wide));
  vec3 ink = vec3(0.0);
  float depth = 0.0;
  for (int i = 0; i < 3; i++) {
    float layer = float(i);
    depth = at.y - crest(at.x, layer);
    if (depth >= 0.0) {
      float light = 0.7 * exp(-depth / (30.0 + 26.0 * layer))
        + 0.25 * exp(-depth / (90.0 + 30.0 * layer));
      light *= 0.7 + 0.16 * layer;
      if (depth < 2.5) light = 1.0;
      ink = sand(light * glow * hush, id);
      break;
    }
  }

  if (depth < 0.0) {
    float haze = (0.09 * exp(depth / 36.0) + 0.045 * exp(depth / 130.0)) * glow * calm;
    for (int i = 0; i < 2; i++) {
      int drift = int(time * (5.0 + 4.0 * float(i)) / grain);
      vec3 speck = spray(haze, id - ivec2(0, drift), 900 + i);
      if (speck != vec3(0.0)) ink = speck;
    }
  }
  color = vec4(ink, 1.0);
}`;
