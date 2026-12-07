import React from 'react';
import { Text, type TextProps } from 'react-native';

import { COLOR_SIDEBAR_ACCENT } from '@/theme/brandColors';

export function CriaChatWordmark({ style, ...rest }: TextProps) {
  return (
    <Text accessibilityRole="text" style={style} {...rest}>
      cria
      <Text style={{ color: COLOR_SIDEBAR_ACCENT }}>.</Text>
      chat
    </Text>
  );
}