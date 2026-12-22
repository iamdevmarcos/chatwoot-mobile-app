import React, { PropsWithChildren } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';

import { useChatsPalette } from '@/screens/chats/chatsPalette';

const nativeGlass =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

const BLUR_AMOUNT = 6;

const GLASS = {
  light: {
    surface: 'linear-gradient(180deg, rgba(255, 255, 255, 0.6), rgba(238, 238, 238, 0.24))',
    rim: 'inset 1px 1.5px 1px rgba(255, 255, 255, 1), inset -1px -1.5px 1px rgba(255, 255, 255, 0.8), inset 0 -6px 10px rgba(12, 12, 12, 0.05)',
    edge: 'rgba(12, 12, 12, 0.14)',
  },
  dark: {
    surface: 'linear-gradient(180deg, rgba(72, 72, 76, 0.5), rgba(28, 28, 30, 0.3))',
    rim: 'inset 1px 1.5px 1px rgba(255, 255, 255, 0.42), inset -1px -1.5px 1px rgba(255, 255, 255, 0.2), inset 0 6px 10px rgba(255, 255, 255, 0.06)',
    edge: 'rgba(255, 255, 255, 0.12)',
  },
};

export const MyDayGlass = ({ radius, children }: PropsWithChildren<{ radius: number }>) => {
  const palette = useChatsPalette();
  const scheme = palette.isDark ? 'dark' : 'light';

  if (nativeGlass) {
    return (
      <View>
        <GlassView
          colorScheme={scheme}
          glassEffectStyle="regular"
          isInteractive
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
        {children}
      </View>
    );
  }

  const glass = GLASS[scheme];
  const blur = {
    blurType: scheme,
    blurAmount: BLUR_AMOUNT,
    overlayColor: 'transparent',
    reducedTransparencyFallbackColor: palette.canvas,
  } as const;
  const surface = (
    <View
      collapsableChildren={false}
      style={{
        borderRadius: radius,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: glass.edge,
        experimental_backgroundImage: glass.surface,
        boxShadow: glass.rim,
      }}>
      {children}
    </View>
  );

  return (
    <View style={{ borderRadius: radius, overflow: 'hidden' }}>
      {Platform.OS === 'android' ? (
        <BlurView {...blur}>{surface}</BlurView>
      ) : (
        <>
          <BlurView {...blur} style={StyleSheet.absoluteFill} />
          {surface}
        </>
      )}
    </View>
  );
};
