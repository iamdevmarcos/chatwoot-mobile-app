import React from 'react';
import { Text, View } from 'react-native';

import { tailwind } from '@/theme';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { BrandEmptySymbol } from '@/svg-icons';
import i18n from '@/i18n';
import { CriaChatWordmark } from './CriaChatWordmark';

const SYMBOL_STROKE_LIGHT = '#C7C7C7';
const SYMBOL_STROKE_DARK = 'rgba(255, 255, 255, 0.28)';

export function EmptyConversations() {
  const palette = useChatsPalette();
  const symbolStroke = palette.isDark ? SYMBOL_STROKE_DARK : SYMBOL_STROKE_LIGHT;

  return (
    <View
      style={[
        tailwind.style('flex-1 justify-center px-8'),
        { paddingTop: 48, paddingBottom: 96, minHeight: 360 },
      ]}>
      <View style={[tailwind.style('items-center mb-8'), { overflow: 'hidden', height: 120 }]}>
        <BrandEmptySymbol size={128} stroke={symbolStroke} />
      </View>
      <Text
        accessibilityRole="header"
        style={{
          color: palette.ink,
          fontSize: 20,
          lineHeight: 26,
          letterSpacing: -0.2,
          fontFamily: 'Inter-600-20',
          textAlign: 'center',
        }}>
        {i18n.t('CONVERSATION.LIST_EMPTY.TITLE')}
      </Text>
      <Text
        style={{
          marginTop: 8,
          color: palette.muted,
          fontSize: 16,
          lineHeight: 24,
          fontFamily: 'Inter-400-20',
          textAlign: 'center',
        }}>
        {i18n.t('CONVERSATION.LIST_EMPTY.BODY_BEFORE')}
        <CriaChatWordmark
          style={{
            color: palette.muted,
            fontSize: 16,
            lineHeight: 24,
            fontFamily: 'Inter-400-20',
          }}
        />
        {i18n.t('CONVERSATION.LIST_EMPTY.BODY_AFTER')}
      </Text>
    </View>
  );
}