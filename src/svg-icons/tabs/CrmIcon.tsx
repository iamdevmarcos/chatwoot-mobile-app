import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { TabIconProps, tabIconCanvas } from './frame';

const TRENDING_UP = 'M22 7l-8.5 8.5-5-5L2 17M16 7h6v6';

const TrendingUpIcon = ({ compact, weight }: TabIconProps & { weight: number }) => {
  const stroke = useTailwind().color('text-gray-950');
  return (
    <Svg {...tabIconCanvas(compact, 49, 20)} fill="none">
      <Path
        d={TRENDING_UP}
        stroke={stroke}
        strokeWidth={weight}
        strokeLinecap="round"
        strokeLinejoin="round"
        transform="translate(12.5 8)"
      />
    </Svg>
  );
};

export const CrmIconOutline = ({ compact }: TabIconProps = {}) => (
  <TrendingUpIcon compact={compact} weight={1.6} />
);

export const CrmIconFilled = ({ compact }: TabIconProps = {}) => (
  <TrendingUpIcon compact={compact} weight={2.2} />
);
