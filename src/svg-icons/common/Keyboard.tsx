import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

import { IconProps } from '../../types';

export const KeyboardIcon = ({ stroke = 'black' }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="5" width="20" height="14" rx="3" stroke={stroke} strokeWidth="1.5" />
    <Path
      d="M6 9H6.01M10 9H10.01M14 9H14.01M18 9H18.01M6 12H6.01M10 12H10.01M14 12H14.01M18 12H18.01M8 15.5H16"
      stroke={stroke}
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </Svg>
);
