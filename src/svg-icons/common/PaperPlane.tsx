import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { IconProps } from '../../types';

export const PaperPlaneIcon = ({ fill = 'black' }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="M4.2 3.3C3.5 2.95 2.72 3.6 2.95 4.35L4.9 10.7L13 12L4.9 13.3L2.95 19.65C2.72 20.4 3.5 21.05 4.2 20.7L21 12.9C21.75 12.55 21.75 11.45 21 11.1L4.2 3.3Z"
      fill={fill}
    />
  </Svg>
);
