import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { IconProps } from '@/types';

export const BotIcon = ({ stroke = '#858585', strokeWidth = 1.5 }: IconProps): JSX.Element => {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 8V4H8"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect x="4" y="8" width="16" height="12" rx="2" stroke={stroke} strokeWidth={strokeWidth} />
      <Circle cx="9" cy="13" r="1" fill={stroke} />
      <Circle cx="15" cy="13" r="1" fill={stroke} />
      <Path
        d="M4 14H2M22 14H20"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};
