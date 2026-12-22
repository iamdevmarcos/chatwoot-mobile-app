import React from 'react';
import { Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { ScalePressable } from '@/screens/crm/components/crmUi';
import { useTailwind } from '@/theme/useTailwind';
import type { ConversationStatus } from '@/types';

import { statusPills } from '../contactPageModel';

const MIN_FONT_SCALE = 0.8;

export const StatusPills = ({
  status,
  onSelect,
}: {
  status: ConversationStatus;
  onSelect: (status: ConversationStatus) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('flex-row gap-2')}>
      {statusPills(status).map(pill => (
        <ScalePressable
          key={pill.status}
          testID={`contact-status-${pill.status}`}
          accessibilityRole="button"
          accessibilityState={{ selected: pill.selected }}
          onPress={() => onSelect(pill.status)}
          style={[
            tailwind.style('flex-1 h-11 px-1.5 rounded-full items-center justify-center'),
            { backgroundColor: pill.selected ? palette.ink : palette.field },
          ]}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={MIN_FONT_SCALE}
            style={[
              tailwind.style('text-sm font-inter-medium-24'),
              { color: pill.selected ? palette.canvas : palette.ink },
            ]}>
            {i18n.t(pill.labelKey)}
          </Text>
        </ScalePressable>
      ))}
    </View>
  );
};
