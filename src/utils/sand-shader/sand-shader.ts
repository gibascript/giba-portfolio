/** Names of the `--swell-*` colors, in the order of `tones` in the shaders. */
export const toneNames = ['deep', 'body', 'crest', 'spray', 'spark'];

/**
 * Start of every sand shader: the common uniforms and how light becomes grain.
 *
 * @remarks
 * `size` is the area in CSS pixels, `grain` the side of a grain, `time` the
 * moment in seconds and `tones` the colors of {@link toneNames}. For the grain
 * `id`: `random` gives three numbers from 0 to 1; `sand` rounds a light, from 0
 * to 1, at random to black or to one of three tones (the deepest one dimmed),
 * drawn again every few seconds; `spray` lights a few loose specks, more of
 * them the thicker the `haze`, and black elsewhere.
 */
export const sandShader = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 size;
uniform float grain;
uniform float time;
uniform vec3 tones[${toneNames.length}];
out vec4 color;

vec3 random(ivec2 id, int salt) {
  uvec3 v = uvec3(id + 4096, salt) * 1664525u + 1013904223u;
  v += v.yzx * v.zxy;
  v ^= v >> 16u;
  v += v.yzx * v.zxy;
  return vec3(v >> 8u) / 16777216.0;
}

vec3 sand(float light, ivec2 id) {
  vec3 roll = random(id, 2 + int(time / 2.6 + random(id, 1).x));
  int tone = min(int(light * 3.0 * (0.55 + 0.9 * roll.y) + roll.z), 3);
  if (tone <= 0) return vec3(0.0);
  return tones[tone - 1] * (tone == 1 ? 0.45 : 1.0);
}

vec3 spray(float haze, ivec2 id, int salt) {
  vec3 speck = random(id, salt);
  if (speck.x >= haze) return vec3(0.0);
  float twinkle = 0.6 + 0.4 * sin(time * (0.6 + speck.y) + speck.z * 40.0);
  float fade = min(1.0, 2.0 - 2.0 * speck.x / haze);
  return tones[speck.z > 0.8 ? 4 : 3] * fade * twinkle;
}
`;
