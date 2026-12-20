import { useTailwind } from '@/theme/useTailwind';
import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { CRM_TONES } from './crmUi';

const SIZE = 40;

export const CrmCircleButton = ({
  label,
  onPress,
  testID,
  marked,
  count,
  expanded,
  filled,
  icon,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  marked?: boolean;
  count?: number;
  expanded?: boolean;
  filled?: boolean;
  icon: ReactNode;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded == null ? undefined : { expanded }}
      hitSlop={2}
      onPress={onPress}
      style={[
        tailwind.style('items-center justify-center'),
        {
          width: SIZE,
          height: SIZE,
          borderRadius: SIZE / 2,
          backgroundColor: filled ? palette.ink : palette.field,
        },
      ]}>
      {icon}
      {count && count > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: -2,
            right: -2,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            paddingHorizontal: 4,
            backgroundColor: palette.ink,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text
            style={{
              color: palette.canvas,
              fontSize: 10,
              fontWeight: '700',
              lineHeight: 12,
            }}>
            {count}
          </Text>
        </View>
      ) : marked ? (
        <View
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: CRM_TONES.neon,
          }}
        />
      ) : null}
    </Pressable>
  );
};
