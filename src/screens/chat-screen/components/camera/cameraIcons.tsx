import React from 'react';
import { Circle, Path, Rect, Svg } from 'react-native-svg';

const WHITE = '#FFFFFF';
const STROKE_WIDTH = 1.75;

const line = {
  stroke: WHITE,
  strokeWidth: STROKE_WIDTH,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const FlashIcon = ({ off }: { off: boolean }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M13 2.5L5 13.5H11L10 21.5L19 10H13L13 2.5Z" {...line} />
    {off ? <Path d="M3.5 3.5L20.5 20.5" {...line} /> : null}
  </Svg>
);

export const FlipCameraIcon = () => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M20 11A8 8 0 0 0 5.6 7.2L4 9M4 4.5V9H8.5" {...line} />
    <Path d="M4 13A8 8 0 0 0 18.4 16.8L20 15M20 19.5V15H15.5" {...line} />
  </Svg>
);

export const GalleryIcon = () => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="4" {...line} />
    <Circle cx="8.5" cy="8.5" r="1.75" {...line} />
    <Path d="M21 15.5L16.5 11L6 21" {...line} />
  </Svg>
);

export const VideoIcon = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="5" width="14" height="14" rx="4" fill={WHITE} />
    <Path d="M18 10.5L22 7.5V16.5L18 13.5V10.5Z" fill={WHITE} {...line} />
  </Svg>
);
