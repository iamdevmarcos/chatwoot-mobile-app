import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type ContactPageIconProps = {
  color: string;
  size?: number;
};

const DEFAULT_SIZE = 22;

const line = {
  fill: 'none',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export const PhoneIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M5 4h4l1.5 5-2.2 1.6a12 12 0 0 0 5.1 5.1L15 13.5l5 1.5v4a1 1 0 0 1-1 1C11 20 4 13 4 5a1 1 0 0 1 1-1z"
      stroke={color}
      {...line}
    />
  </Svg>
);

export const MailIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={3} y={5} width={18} height={14} rx={3} stroke={color} {...line} />
    <Path d="M4 8l8 5 8-5" stroke={color} {...line} />
  </Svg>
);

export const CopyIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x={8} y={8} width={12} height={12} rx={3} stroke={color} {...line} />
    <Path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke={color} {...line} />
  </Svg>
);

export const MacroIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M13 3L5 14h6l-1 7 8-11h-6z" stroke={color} {...line} />
  </Svg>
);

export const InfoIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8.5} stroke={color} {...line} />
    <Path d="M12 11v5M12 8v.1" stroke={color} {...line} />
  </Svg>
);

export const MergeIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 4v8a4 4 0 0 0 4 4h6M14 13l3 3-3 3" stroke={color} {...line} />
  </Svg>
);

export const ShareIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" stroke={color} {...line} />
  </Svg>
);

export const BlockIcon = ({ color, size = DEFAULT_SIZE }: ContactPageIconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx={12} cy={12} r={8} stroke={color} {...line} />
    <Path d="M6.5 6.5l11 11" stroke={color} {...line} />
  </Svg>
);
