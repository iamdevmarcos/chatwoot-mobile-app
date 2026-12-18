import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

type CrmIconProps = {
  color: string;
  size?: number;
};

const DEFAULT_SIZE = 20;
const STROKE = 1.8;

const line = {
  fill: 'none',
  strokeWidth: STROKE,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const MoreIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={5} cy={12} r={1.8} fill={color} />
    <Circle cx={12} cy={12} r={1.8} fill={color} />
    <Circle cx={19} cy={12} r={1.8} fill={color} />
  </Svg>
);

export const ChevronDownIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 9l6 6 6-6" stroke={color} {...line} />
  </Svg>
);

export const ChevronRightIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M9 6l6 6-6 6" stroke={color} {...line} />
  </Svg>
);

export const LockIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 11h12v9H6z" stroke={color} {...line} />
    <Path d="M8.5 11V8a3.5 3.5 0 017 0v3" stroke={color} {...line} />
  </Svg>
);

export const SparkIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" fill={color} />
  </Svg>
);

export const SearchIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={11} cy={11} r={6.5} stroke={color} {...line} />
    <Path d="M16 16l4 4" stroke={color} {...line} />
  </Svg>
);

export const ArchiveIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 5h16v4H4zM5.5 9v10h13V9M10 13h4" stroke={color} {...line} />
  </Svg>
);

export const SortIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3" stroke={color} {...line} />
  </Svg>
);

export const CheckIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={color} {...line} />
  </Svg>
);

export const CalendarIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4" stroke={color} {...line} />
  </Svg>
);

export const PlusIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" stroke={color} {...line} />
  </Svg>
);
