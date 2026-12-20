import { useTailwind } from '@/theme/useTailwind';
import React, { type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { CRM_TONES } from './crmUi';

const SIZE = 40;

export const CrmCircleButton = ({
  label,
  onPress,
  testID,
  marked,
  expanded,
  icon,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  marked?: boolean;
  expanded?: boolean;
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
          backgroundColor: palette.field,
        },
      ]}>
      {icon}
      {marked ? (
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
