import { useTailwind } from '@/theme/useTailwind';
import React, { PropsWithChildren } from 'react';
import { Platform, View } from 'react-native';

import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

const useLiquidGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

export const ReplyGlassCircle = ({ children }: PropsWithChildren) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('h-10 w-10 items-center justify-center')}>
      {useLiquidGlass ? (
        <GlassView
          pointerEvents="none"
          colorScheme={tailwind.isDark ? 'dark' : 'light'}
          glassEffectStyle="regular"
          isInteractive
          style={[tailwind.style('absolute inset-0'), { borderRadius: 20 }]}
        />
      ) : (
        <View
          style={tailwind.style(
            'absolute inset-0 rounded-full bg-white border-[0.5px] border-blackA-A6',
          )}
        />
      )}
      {children}
    </View>
  );
};
