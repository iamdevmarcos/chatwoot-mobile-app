import React from 'react';
import { Text, View } from 'react-native';

import { tailwind } from '@/theme';
import { EmptyStateIcon } from '@/svg-icons';

const INK = '#0C0C0C';
const INK_MUTED = '#5C5C5C';

export function EmptyConversations() {
  return (
    <View
      style={[
        tailwind.style('flex-1 justify-center px-8'),
        { paddingTop: 72, paddingBottom: 96, minHeight: 360 },
      ]}>
      <View style={tailwind.style('items-center mb-6')}>
        <EmptyStateIcon />
      </View>
      <Text
        style={{
          color: INK,
          fontSize: 20,
          lineHeight: 26,
          letterSpacing: -0.2,
          fontFamily: 'Inter-600-20',
          textAlign: 'center',
        }}>
        Nenhuma conversa por aqui
      </Text>
      <Text
        style={{
          marginTop: 8,
          color: INK_MUTED,
          fontSize: 16,
          lineHeight: 24,
          fontFamily: 'Inter-400-20',
          textAlign: 'center',
        }}>
        Quando um cliente chamar, o cria.chat avisa você.
      </Text>
    </View>
  );
}