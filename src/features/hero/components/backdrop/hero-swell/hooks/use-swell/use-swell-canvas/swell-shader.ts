import { shorelinePoints } from '@/features/hero/utils/shoreline';

/** Quiet boxes the fragment shader takes. */
export const maxQuietBoxes = 12;

/** Corners of one triangle that covers the whole canvas, as x and y pairs. */
export const coveringTriangle = new Float32Array([-1, -1, 3, -1, -1, 3]);

/** Places the {@link coveringTriangle}, given as the attribute 0. */
export const vertexShader = `#version 300 es
layout(location = 0) in vec2 corner;

void main() {
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

/**
 * Three swells, the nearest first. Each grain belongs to the first one whose
 * crest is above it and takes its light, strongest at the crest. A random
 * number, drawn again every few seconds, rounds that light to black or to one
 * of three tones (the deepest one dimmed), which makes the texture. Above the
 * last crest, specks of spray drift up.
 *
 * @remarks
 * Lengths are CSS pixels from the top left, `time` is in seconds and `wide` is
 * 1 while the hero shows its two columns, 0 when they stack. The crests bend
 * to stay below the `shore`, a line under the text; light and spray are zero
 * on the `quiet` boxes and around them, whatever the shape does.
 */
export const fragmentShader = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 size;
uniform float grain;
uniform float time;
uniform float wide;
uniform vec3 tones[5];
uniform vec4 quiet[${maxQuietBoxes}];
uniform float shore[${shorelinePoints}];
out vec4 color;

vec3 random(ivec2 at, int salt) {
  uvec3 v = uvec3(at + 4096, salt) * 1664525u + 1013904223u;
  v += v.yzx * v.zxy;
  v ^= v >> 16u;
  v += v.yzx * v.zxy;
  return vec3(v >> 8u) / 16777216.0;
}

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
  float start = random(id, 1).x;
  vec3 roll = random(id, 2 + int(time / 2.6 + start));

  int tone = 0;
  float depth = 0.0;
  for (int i = 0; i < 3; i++) {
    float layer = float(i);
    depth = at.y - crest(at.x, layer);
    if (depth >= 0.0) {
      float light = 0.7 * exp(-depth / (30.0 + 26.0 * layer))
        + 0.25 * exp(-depth / (90.0 + 30.0 * layer));
      light *= 0.7 + 0.16 * layer;
      if (depth < 2.5) light = 1.0;
      tone = min(int(light * glow * hush * 3.0 * (0.55 + 0.9 * roll.y) + roll.z), 3);
      break;
    }
  }

  vec3 ink = vec3(0.0);
  if (tone > 0) ink = tones[tone - 1] * (tone == 1 ? 0.45 : 1.0);

  if (depth < 0.0) {
    float haze = (0.09 * exp(depth / 36.0) + 0.045 * exp(depth / 130.0)) * glow * calm;
    for (int i = 0; i < 2; i++) {
      int drift = int(time * (5.0 + 4.0 * float(i)) / grain);
      vec3 speck = random(id - ivec2(0, drift), 900 + i);
      if (speck.x < haze) {
        float twinkle = 0.6 + 0.4 * sin(time * (0.6 + speck.y) + speck.z * 40.0);
        ink = tones[speck.z > 0.8 ? 4 : 3] * min(1.0, 2.0 - 2.0 * speck.x / haze) * twinkle;
      }
    }
  }
  color = vec4(ink, 1.0);
}`;
