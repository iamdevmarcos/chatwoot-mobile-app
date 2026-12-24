const DARK_INK = '#0C0C0C';
const LIGHT_INK = '#FFFFFF';
const HEX_COLOR = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const EQUAL_CONTRAST_LUMINANCE = 0.179;

function linearChannel(hex: string): number {
  const value = parseInt(hex, 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function labelInk(background: string): string {
  const match = HEX_COLOR.exec(background);
  if (!match) return DARK_INK;
  const [red, green, blue] = match.slice(1).map(linearChannel);
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return luminance > EQUAL_CONTRAST_LUMINANCE ? DARK_INK : LIGHT_INK;
}
