const FULL_CIRCLE = Math.PI * 2;
const DEFAULT_SMOOTHNESS = 4;
const DEFAULT_STEP = 0.01;

interface SuperellipseOptions {
  smoothness?: number;
  step?: number;
}

export function generateSuperellipsePath(
  width: number,
  height: number,
  options: SuperellipseOptions = {},
) {
  if (width <= 0 || height <= 0) {
    return '';
  }

  const { smoothness = DEFAULT_SMOOTHNESS, step = DEFAULT_STEP } = options;
  const a = width / 2;
  const b = height / 2;
  const exponent = 2 / smoothness;
  let path = '';

  for (let angle = 0; angle <= FULL_CIRCLE + step; angle += step) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = a + Math.sign(cos) * Math.pow(Math.abs(cos), exponent) * a;
    const y = b + Math.sign(sin) * Math.pow(Math.abs(sin), exponent) * b;
    path += angle === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`;
  }

  return `${path} Z`;
}
