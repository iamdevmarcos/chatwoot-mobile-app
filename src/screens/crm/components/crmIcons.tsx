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

export const SlidersIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 7h10M18 7h2M4 17h2M10 17h10" stroke={color} {...line} />
    <Circle cx={16} cy={7} r={2} stroke={color} {...line} />
    <Circle cx={8} cy={17} r={2} stroke={color} {...line} />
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

export const CloseIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} {...line} />
  </Svg>
);

export const EyeIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M2.5 12S6 6.5 12 6.5 21.5 12 21.5 12 18 17.5 12 17.5 2.5 12 2.5 12z"
      stroke={color}
      {...line}
    />
    <Circle cx={12} cy={12} r={2.5} stroke={color} {...line} />
  </Svg>
);

export const ChatIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M20 12a7.5 7.5 0 01-10.9 6.7L4.5 20l1.3-4.2A7.5 7.5 0 1120 12z"
      stroke={color}
      {...line}
    />
  </Svg>
);

export const NoteIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M14.5 4.5l5 5L9 20H4v-5zM12.5 6.5l5 5" stroke={color} {...line} />
  </Svg>
);

export const AlertIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8} stroke={color} {...line} />
    <Path d="M12 8v5.2" stroke={color} {...line} />
    <Path d="M12 16.2v.6" stroke={color} {...line} />
  </Svg>
);

export const ClockIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8} stroke={color} {...line} />
    <Path d="M12 7.5V12l3 2" stroke={color} {...line} />
  </Svg>
);

export const ListIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" stroke={color} {...line} />
  </Svg>
);

export const BellIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 17h12l-1.5-2V11a4.5 4.5 0 0 0-9 0v4zM10 20h4" stroke={color} {...line} />
  </Svg>
);

export const TrashIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" stroke={color} {...line} />
  </Svg>
);

export const ChevronLeftIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M15 5l-7 7 7 7" stroke={color} {...line} />
  </Svg>
);

export const StageIcon = ({ color, size = DEFAULT_SIZE }: CrmIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4.5 5h4v14h-4zM10 5h4v9h-4zM15.5 5h4v5h-4z" stroke={color} {...line} />
  </Svg>
);
