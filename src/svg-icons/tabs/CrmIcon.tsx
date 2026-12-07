import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { Rect } from 'react-native-svg';

import { TabIconProps, tabIconCanvas } from './frame';

export const CrmIconOutline = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  const stroke = tailwind.color('text-gray-950');
  return (
    <Svg {...tabIconCanvas(compact, 49)} fill="none">
      <Rect x="14" y="8" width="6" height="16" rx="1.5" stroke={stroke} strokeWidth="1.5" />
      <Rect x="22" y="8" width="6" height="11" rx="1.5" stroke={stroke} strokeWidth="1.5" />
      <Rect x="30" y="8" width="6" height="14" rx="1.5" stroke={stroke} strokeWidth="1.5" />
    </Svg>
  );
};

export const CrmIconFilled = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  const fill = tailwind.color('text-gray-950');
  return (
    <Svg {...tabIconCanvas(compact, 49)} fill="none">
      <Rect x="14" y="8" width="6" height="16" rx="1.5" fill={fill} />
      <Rect x="22" y="8" width="6" height="11" rx="1.5" fill={fill} />
      <Rect x="30" y="8" width="6" height="14" rx="1.5" fill={fill} />
    </Svg>
  );
};
