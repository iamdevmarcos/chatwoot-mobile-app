import React from 'react';
import { Platform, View } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

import { useTailwind } from '@/theme/useTailwind';

const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

export const HEADER_GLASS_SIZE = 44;

export const HeaderGlass = () => {
  const tailwind = useTailwind();
  if (useLiquidGlass) {
    return (
      <GlassView
        colorScheme={tailwind.isDark ? 'dark' : 'light'}
        glassEffectStyle="regular"
        isInteractive
        style={[tailwind.style('absolute inset-0'), { borderRadius: HEADER_GLASS_SIZE / 2 }]}
      />
    );
  }
  return (
    <View
      style={tailwind.style(
        'absolute inset-0 rounded-full bg-white/95 border-[0.5px] border-blackA-A6',
      )}
    />
  );
};
