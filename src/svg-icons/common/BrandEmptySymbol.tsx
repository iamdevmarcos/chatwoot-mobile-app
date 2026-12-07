import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

const VIEWBOX = { minX: 184, minY: 184, size: 656 };
const DOT_R = 64;
const DOTS = [
  { x: 170, y: 112, opacity: 0.55 },
  { x: 70, y: 328, opacity: 1 },
  { x: 170, y: 540, opacity: 0.4 },
] as const;

import { COLOR_BRAND, COLOR_SIDEBAR, COLOR_SIDEBAR_ACCENT } from '@/theme/brandColors';

const DOT_FILLS = [COLOR_SIDEBAR_ACCENT, COLOR_BRAND, COLOR_SIDEBAR] as const;

type Props = {
  size?: number;
  stroke?: string;
};

export function BrandEmptySymbol({ size = 112, stroke = '#C7C7C7' }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`${VIEWBOX.minX} ${VIEWBOX.minY} ${VIEWBOX.size} ${VIEWBOX.size}`}
      fill="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Path
        d="M493 188L520 188A324 324 0 0 1 838 450L718.5 450A208 208 0 0 0 520 304L493 304Z"
        stroke={stroke}
        strokeWidth={14}
        strokeLinejoin="round"
      />
      <Path
        d="M493 836L520 836A324 324 0 0 0 838 574L718.5 574A208 208 0 0 1 520 720L493 720Z"
        stroke={stroke}
        strokeWidth={14}
        strokeLinejoin="round"
      />
      {DOTS.map((dot, index) => (
        <Circle
          key={index}
          cx={dot.x}
          cy={dot.y}
          r={DOT_R}
          fill={DOT_FILLS[index]}
          fillOpacity={dot.opacity}
        />
      ))}
    </Svg>
  );
}