/**
 * Red, green and blue, from 0 to 1, of a CSS hex color seen over black. The
 * palette stores its dimmed hues with alpha, which WebGL would not blend.
 *
 * @param hex - `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa`.
 *
 * @example
 * hexOverBlack('#ff000080') // about [0.5, 0, 0]
 */
export function hexOverBlack(hex: string) {
  const digits = hex.trim().slice(1);
  const pairs =
    digits.length < 6
      ? [...digits].map((digit) => digit + digit)
      : (digits.match(/../g) ?? []);
  const [red, green, blue, alpha = 1] = pairs.map(
    (pair) => parseInt(pair, 16) / 255,
  );

  return [red * alpha, green * alpha, blue * alpha];
}
