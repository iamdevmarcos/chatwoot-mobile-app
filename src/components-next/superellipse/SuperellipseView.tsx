import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { generateSuperellipsePath } from '@/utils/superellipse';

interface SuperellipseViewProps {
  color: string;
  smoothness?: number;
  strokeColor?: string;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function SuperellipseView({
  color,
  smoothness,
  strokeColor,
  strokeWidth = 0,
  style,
  children,
}: SuperellipseViewProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const path = useMemo(
    () =>
      size.width > 0 && size.height > 0
        ? generateSuperellipsePath(size.width, size.height, { smoothness })
        : '',
    [size.height, size.width, smoothness],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize(current =>
      current.width === width && current.height === height ? current : { width, height },
    );
  };

  return (
    <View onLayout={onLayout} style={style}>
      {path ? (
        <Svg
          width={size.width}
          height={size.height}
          style={StyleSheet.absoluteFill}
          pointerEvents="none">
          <Path
            d={path}
            fill={color}
            stroke={strokeWidth > 0 ? strokeColor : undefined}
            strokeWidth={strokeWidth > 0 ? strokeWidth : undefined}
          />
        </Svg>
      ) : null}
      {children}
    </View>
  );
}
