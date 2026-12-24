const softwareRenderers =
  /swiftshader|llvmpipe|softpipe|microsoft basic render driver/i;

/**
 * Whether `name`, a WebGL renderer, is one that emulates the GPU in software.
 * An unknown or empty name counts as hardware.
 *
 * @example
 * isSoftwareRenderer('llvmpipe, or similar') // true
 * isSoftwareRenderer('ANGLE (Apple, ANGLE Metal Renderer: Apple M3)') // false
 */
export function isSoftwareRenderer(name: string) {
  return softwareRenderers.test(name);
}

/**
 * Whether `name` is the one Chromium and Safari give to every WebGL renderer,
 * which says nothing about the real one.
 */
export function isMaskedRenderer(name: string) {
  return name === 'WebKit WebGL';
}
