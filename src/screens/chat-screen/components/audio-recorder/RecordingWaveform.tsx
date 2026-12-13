import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';

const WAVE_HEIGHT = 32;
const BAR_WIDTH = 2;
const BAR_GAP = 1;
const BAR_MIN_HEIGHT = 3;
const BAR_STRIDE = BAR_WIDTH + BAR_GAP;

export const RecordingWaveform = ({ levels }: { levels: number[] }) => {
  const tailwind = useTailwind();
  const [width, setWidth] = useState(0);
  const capacity = width > 0 ? Math.max(1, Math.floor((width + BAR_GAP) / BAR_STRIDE)) : 0;
  const visible = capacity > 0 ? levels.slice(-capacity) : [];
  const color = tailwind.color('text-gray-800') as string;

  const onLayout = (event: LayoutChangeEvent) => {
    const next = Math.floor(event.nativeEvent.layout.width);
    setWidth(current => (current === next ? current : next));
  };

  return (
    <View
      onLayout={onLayout}
      style={{
        flex: 1,
        height: WAVE_HEIGHT,
        flexDirection: 'row',
        alignItems: 'center',
        gap: BAR_GAP,
        overflow: 'hidden',
      }}>
      {visible.map((level, index) => (
        <View
          key={`${levels.length - visible.length + index}`}
          style={{
            width: BAR_WIDTH,
            height: Math.max(BAR_MIN_HEIGHT, Math.round(level * WAVE_HEIGHT)),
            borderRadius: BAR_WIDTH,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
};
