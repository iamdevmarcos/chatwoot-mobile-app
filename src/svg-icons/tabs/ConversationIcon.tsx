import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { Path } from 'react-native-svg';
import { TabIconProps, tabIconCanvas } from './frame';

const MESSAGE_CIRCLE = 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z';

export const ConversationIconOutline = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  return (
    <Svg {...tabIconCanvas(compact, 48, 16)} fill="none">
      <Path
        d={MESSAGE_CIRCLE}
        transform="translate(12 4)"
        stroke={tailwind.color('text-gray-950')}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
};

export const ConversationIconFilled = ({ compact }: TabIconProps = {}) => {
  const tailwind = useTailwind();
  return (
    <Svg {...tabIconCanvas(compact, 48, 16)} fill="none">
      <Path d={MESSAGE_CIRCLE} transform="translate(12 4)" fill={tailwind.color('text-gray-950')} />
    </Svg>
  );
};
