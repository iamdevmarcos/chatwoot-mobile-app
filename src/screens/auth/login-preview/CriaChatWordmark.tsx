import React from 'react';
import { Text, type TextProps } from 'react-native';

const NEON = '#70F250';

export function CriaChatWordmark({ style, ...rest }: TextProps) {
  return (
    <Text accessibilityRole="text" style={style} {...rest}>
      cria
      <Text style={{ color: NEON }}>.</Text>
      chat
    </Text>
  );
}
