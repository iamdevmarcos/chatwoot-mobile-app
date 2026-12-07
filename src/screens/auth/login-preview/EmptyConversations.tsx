import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { tailwind } from '@/theme';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import i18n from '@/i18n';
import { CriaChatWordmark } from './CriaChatWordmark';

import { COLOR_BRAND } from '@/theme/brandColors';
const INK = '#0C0C0C';
const ICON_BOX_WIDTH = 240;
const ICON_BOX_HEIGHT = 200;
const ICON_WIDTH = 160;
const ICON_HEIGHT = 144;
const COPY_MAX_WIDTH = 290;

const LIGHT = {
  title: INK,
  body: '#5C5C5C',
  bubbleFill: COLOR_BRAND,
  stroke: INK,
};

const DARK = {
  title: '#EEEEEE',
  body: '#A8A8A8',
  bubbleFill: `${COLOR_BRAND}24`,
  stroke: COLOR_BRAND,
};

function QueueClearIcon({ fill, stroke }: { fill: string; stroke: string }) {
  return (
    <Svg width={ICON_WIDTH} height={ICON_HEIGHT} viewBox="0 0 120 108" fill="none">
      <Path
        d="M20 26a10 10 0 0 1 10-10h56a10 10 0 0 1 10 10v38a10 10 0 0 1-10 10H58L40 90V74h-10a10 10 0 0 1-10-10z"
        fill={fill}
        stroke={stroke}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path
        d="M44 46l10 10 20-22"
        stroke={stroke}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={10} cy={30} r={3.5} fill={stroke} />
      <Path d="M108 8v12M102 14h12" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function EmptyConversations() {
  const palette = useChatsPalette();
  const tone = palette.isDark ? DARK : LIGHT;

  return (
    <View
      testID="conversation-empty"
      style={[
        tailwind.style('flex-1 items-center justify-center'),
        { minHeight: 360, paddingHorizontal: 24, paddingBottom: 72 },
      ]}>
      <View
        style={{
          width: ICON_BOX_WIDTH,
          height: ICON_BOX_HEIGHT,
          marginBottom: 8,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <QueueClearIcon fill={tone.bubbleFill} stroke={tone.stroke} />
      </View>
      <Text
        accessibilityRole="header"
        style={{
          marginBottom: 8,
          color: tone.title,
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
          maxWidth: COPY_MAX_WIDTH,
          marginBottom: 24,
          color: tone.body,
          fontSize: 16,
          lineHeight: 24,
          fontFamily: 'Inter-400-20',
          textAlign: 'center',
        }}>
        {i18n.t('CONVERSATION.LIST_EMPTY.BODY_BEFORE')}
        <CriaChatWordmark
          style={{
            color: tone.body,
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
