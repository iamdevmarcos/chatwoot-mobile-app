import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { IconProps } from '@/types';

export const PinIcon = ({ stroke = '#858585', strokeWidth = 1.5 }: IconProps): JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="M9.5 2.5L12 5l6.5-1.5L16 11l4 1.5-2.5 4.5-4-1.5-3.5 7-2-2 3-6.5-4-1.5 2.5-4.5 4-1.5-3.5-6.5z"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
  </Svg>
);