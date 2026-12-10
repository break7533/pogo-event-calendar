/** WCAG 2 contrast for #RRGGBB colors. */

const HEX_RE = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

function channel(value: string): number {
  const c = Number.parseInt(value, 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance, 0 (black) to 1 (white). */
export function relativeLuminance(hex: string): number {
  const match = HEX_RE.exec(hex);
  if (!match) throw new RangeError(`Invalid #RRGGBB color: "${hex}"`);
  const [, r = "00", g = "00", b = "00"] = match;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Contrast ratio between two colors, 1 to 21. Order does not matter. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** Minimum ratio for normal text (WCAG AA). */
export const TEXT_CONTRAST = 4.5;
