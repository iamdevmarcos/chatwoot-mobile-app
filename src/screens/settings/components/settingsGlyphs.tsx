import React from 'react';
import Svg, { Path } from 'react-native-svg';

import { IconProps } from '@/types';

const ICON_STROKE = '#858585';

const strokeProps = (stroke?: IconProps['stroke']) => ({
  stroke: typeof stroke === 'string' ? stroke : ICON_STROKE,
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const UsersIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" {...strokeProps(stroke)} />
    <Path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" {...strokeProps(stroke)} />
    <Path d="M22 21v-2a4 4 0 0 0-3-3.87" {...strokeProps(stroke)} />
    <Path d="M16 3.13a4 4 0 0 1 0 7.75" {...strokeProps(stroke)} />
  </Svg>
);

export const PenIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M12 20h9" {...strokeProps(stroke)} />
    <Path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" {...strokeProps(stroke)} />
  </Svg>
);

export const ShieldIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M12 3 4 6v6c0 5 3.4 7.6 8 9 4.6-1.4 8-4 8-9V6l-8-3Z" {...strokeProps(stroke)} />
  </Svg>
);

export const SlidersIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h6M9 8h6M17 16h6"
      {...strokeProps(stroke)}
    />
  </Svg>
);

export const FlagIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" {...strokeProps(stroke)} />
    <Path d="M4 22v-7" {...strokeProps(stroke)} />
  </Svg>
);

export const StarIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.8 6.6 19.8l1-6.1L3.2 9.4l6.1-.9L12 3Z"
      {...strokeProps(stroke)}
    />
  </Svg>
);

export const CompassIcon = ({ stroke }: IconProps): React.JSX.Element => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" {...strokeProps(stroke)} />
    <Path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" {...strokeProps(stroke)} />
  </Svg>
);
