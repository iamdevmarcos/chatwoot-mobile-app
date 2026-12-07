import React from 'react';
import { useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { COLOR_BRAND } from '@/theme/brandColors';

interface LoginTopGradientProps {
  height: number;
}

export function LoginTopGradient({ height }: LoginTopGradientProps) {
  const { width } = useWindowDimensions();

  return (
    <Svg
      pointerEvents="none"
      width={width}
      height={height}
      style={{ position: 'absolute', top: 0, left: 0 }}>
      <Defs>
        <LinearGradient id="loginTopGlow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={COLOR_BRAND} stopOpacity={0.08} />
          <Stop offset="0.22" stopColor={COLOR_BRAND} stopOpacity={0.18} />
          <Stop offset="0.42" stopColor={COLOR_BRAND} stopOpacity={0.1} />
          <Stop offset="1" stopColor={COLOR_BRAND} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={height} fill="url(#loginTopGlow)" />
    </Svg>
  );
}