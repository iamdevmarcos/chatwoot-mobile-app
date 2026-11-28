import React from 'react';
import { Image } from 'react-native';

export const ChatwootMark = ({ size = 20 }: { size?: number }) => (
  <Image
    // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
    source={require('@/assets/images/PNG/Símbolo/cria.chat - Simbolo Principal - Verde.png')}
    style={{ width: size, height: size }}
    resizeMode="contain"
  />
);
