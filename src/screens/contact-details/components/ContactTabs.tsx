import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';

import { conversationCountLabel, type ContactTab } from '../contactPageModel';

const TRACK_HEIGHT = 44;
const TRACK_PADDING = 3;
const TRACK_RADIUS = 14;
const SEGMENT_RADIUS = 11;

type ContactTabsProps = {
  tabs: ContactTab[];
  value: ContactTab;
  conversationCount?: number;
  onChange: (tab: ContactTab) => void;
};

export const ContactTabs = ({ tabs, value, conversationCount, onChange }: ContactTabsProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const activeFill = palette.isDark ? palette.mist : palette.canvas;
  return (
    <View
      accessibilityRole="tablist"
      style={[
        tailwind.style('mx-4 mt-4 flex-row'),
        {
          height: TRACK_HEIGHT,
          padding: TRACK_PADDING,
          borderRadius: TRACK_RADIUS,
          backgroundColor: palette.field,
        },
      ]}>
      {tabs.map(tab => {
        const active = tab === value;
        const title = i18n.t(`CONTACT_PAGE.TABS.${tab.toUpperCase()}`);
        const label =
          tab === 'conversations' && conversationCount
            ? `${title} ${conversationCountLabel(conversationCount)}`
            : title;
        return (
          <Pressable
            key={tab}
            testID={`contact-tab-${tab}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(tab)}
            style={[
              tailwind.style('flex-1 items-center justify-center px-1'),
              {
                borderRadius: SEGMENT_RADIUS,
                backgroundColor: active ? activeFill : 'transparent',
              },
            ]}>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style(
                  'text-sm',
                  active ? 'font-inter-semibold-20' : 'font-inter-normal-20',
                ),
                { color: active ? palette.ink : palette.muted },
              ]}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
