import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type GlyphProps = { color?: string };

export const ContactGlyph = ({ color = '#4B5563' }: GlyphProps) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="16" rx="2" stroke={color} strokeWidth={1.7} />
    <Circle cx="9" cy="10" r="2" stroke={color} strokeWidth={1.7} />
    <Path
      d="M6.5 15.5c.6-1.3 1.8-2 2.5-2s1.9.7 2.5 2M14 9.5h4M14 13h4"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
    />
  </Svg>
);

export const ChecklistGlyph = ({ color = '#4B5563' }: GlyphProps) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M9 6h11M9 12h11M9 18h11M4.5 6.5l1.2 1.2L7.8 5M4.5 12.5l1.2 1.2 2.1-2.7M4.5 18.5l1.2 1.2 2.1-2.7"
      stroke={color}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CommercialGlyph = ({ color = '#4B5563' }: GlyphProps) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="7" height="7" rx="1.2" stroke={color} strokeWidth={1.7} />
    <Rect x="14" y="3" width="7" height="7" rx="1.2" stroke={color} strokeWidth={1.7} />
    <Rect x="3" y="14" width="7" height="7" rx="1.2" stroke={color} strokeWidth={1.7} />
    <Rect x="14" y="14" width="7" height="7" rx="1.2" stroke={color} strokeWidth={1.7} />
  </Svg>
);

export const ScriptsGlyph = ({ color = '#4B5563' }: GlyphProps) => (
  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 4.5h9.5A1.5 1.5 0 0 1 19 6v13.2a.8.8 0 0 1-1.2.7L15 18.4l-2.8 1.5a.8.8 0 0 1-.8 0L8.6 18.4 5.8 19.9A.8.8 0 0 1 4.6 19.2V7.2A2.7 2.7 0 0 1 7.3 4.5H8Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M9 9h6M9 12.5h6" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
  </Svg>
);

export const SparkleGlyph = ({ color = '#1D4ED8' }: GlyphProps) => (
  <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 3l1.6 5.2L19 10l-5.4 1.8L12 17l-1.6-5.2L5 10l5.4-1.8L12 3Z"
      stroke={color}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
  </Svg>
);

export const CircleGlyph = ({
  color = '#9CA3AF',
  filled = false,
}: GlyphProps & { filled?: boolean }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Circle
      cx="12"
      cy="12"
      r="8.2"
      stroke={color}
      strokeWidth={1.8}
      fill={filled ? color : 'none'}
    />
    {filled ? (
      <Path
        d="M8.5 12.2l2.2 2.2 4.8-5"
        stroke="#fff"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ) : null}
  </Svg>
);
