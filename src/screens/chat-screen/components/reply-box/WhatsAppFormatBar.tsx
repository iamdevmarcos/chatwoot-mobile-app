import React from 'react';
import { Pressable, Text, type TextStyle, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import type { WhatsAppFormat } from '@/utils/whatsAppFormat';

type FormatButton = {
  format: WhatsAppFormat;
  glyph: string;
  label: string;
  style?: TextStyle;
};

const FORMAT_BUTTONS: FormatButton[] = [
  { format: 'bold', glyph: 'B', label: 'BOLD', style: { fontWeight: '700' } },
  { format: 'italic', glyph: 'I', label: 'ITALIC', style: { fontStyle: 'italic' } },
  {
    format: 'strikethrough',
    glyph: 'S',
    label: 'STRIKETHROUGH',
    style: { textDecorationLine: 'line-through' },
  },
  { format: 'code', glyph: '</>', label: 'CODE' },
  { format: 'ordered-list', glyph: '1.', label: 'ORDERED_LIST' },
  { format: 'unordered-list', glyph: '•', label: 'UNORDERED_LIST', style: { fontSize: 24 } },
  { format: 'quote', glyph: '❝', label: 'QUOTE' },
];

type WhatsAppFormatBarProps = {
  onFormat: (format: WhatsAppFormat) => void;
};

export const WhatsAppFormatBar = ({ onFormat }: WhatsAppFormatBarProps) => {
  const tailwind = useTailwind();

  return (
    <View
      style={tailwind.style(
        'mx-3 mt-6 flex-row overflow-hidden rounded-full border-[0.5px] border-blackA-A6 bg-white',
      )}>
      {FORMAT_BUTTONS.map(({ format, glyph, label, style }) => (
        <Pressable
          key={format}
          testID={`format-${format}`}
          accessibilityRole="button"
          accessibilityLabel={i18n.t(`CONVERSATION.WHATSAPP_FORMAT.${label}`)}
          onPress={() => onFormat(format)}
          style={({ pressed }) =>
            tailwind.style('h-11 flex-1 items-center justify-center', pressed ? 'bg-blackA-A3' : '')
          }>
          <Text
            maxFontSizeMultiplier={1.2}
            style={[tailwind.style('text-[16px] leading-[22px] text-gray-950'), style]}>
            {glyph}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};
