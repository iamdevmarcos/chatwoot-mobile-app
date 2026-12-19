const HEX_SHORT = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i;
const HEX_LONG = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;
const HEX_BASE = 16;

export function hexTint(color: string, alpha: number, fallback: string) {
  const short = HEX_SHORT.exec(color);
  const parts = short ? short.slice(1).map(part => part + part) : HEX_LONG.exec(color)?.slice(1);
  if (!parts) return fallback;
  const [red, green, blue] = parts.map(part => parseInt(part, HEX_BASE));
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
