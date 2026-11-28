import React from 'react';
import { ColorValue, Platform, StyleProp, ViewStyle } from 'react-native';
import {
  GlassView,
  isGlassEffectAPIAvailable,
  isLiquidGlassAvailable,
  type GlassStyle,
} from 'expo-glass-effect';

export const liquidGlassEnabled =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();

interface LiquidGlassProps {
  radius: number;
  tintColor?: ColorValue;
  glassEffectStyle?: GlassStyle;
  style?: StyleProp<ViewStyle>;
}

export function LiquidGlass({
  radius,
  tintColor,
  glassEffectStyle = 'regular',
  style,
}: LiquidGlassProps) {
  if (!liquidGlassEnabled) {
    return null;
  }

  return (
    <GlassView
      colorScheme="light"
      glassEffectStyle={glassEffectStyle}
      isInteractive
      tintColor={tintColor}
      style={[
        {
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          borderRadius: radius,
        },
        style,
      ]}
    />
  );
}
