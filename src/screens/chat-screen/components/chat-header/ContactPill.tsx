import React from 'react';
import { ImageSourcePropType, Pressable, Text, View } from 'react-native';

import { Avatar } from '@/components-next/common/avatar';
import { Icon } from '@/components-next/common/icon';
import { useTailwind } from '@/theme/useTailwind';

import { HEADER_GLASS_SIZE, HeaderGlass } from './HeaderGlass';

const PRESSED_SCALE = 0.97;
const MAX_FONT_SCALE = 1.2;

type ContactPillProps = {
  name: string;
  imageSrc: ImageSourcePropType;
  inboxName?: string;
  channelIcon?: React.ReactNode;
  onPress: () => void;
};

export const ContactPill = ({
  name,
  imageSrc,
  inboxName,
  channelIcon,
  onPress,
}: ContactPillProps) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={inboxName ? `${name}, ${inboxName}` : name}
      style={({ pressed }) => [
        tailwind.style('flex-row items-center flex-shrink gap-2 pl-1 pr-4'),
        {
          minHeight: HEADER_GLASS_SIZE,
          transform: [{ scale: pressed ? PRESSED_SCALE : 1 }],
        },
      ]}>
      <HeaderGlass />
      <Avatar
        size="2xl"
        initialsClassName="text-[13px]"
        src={imageSrc}
        name={name}
        style={tailwind.style('h-9 w-9')}
      />
      <View style={tailwind.style('flex-shrink')}>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT_SCALE}
          style={tailwind.style('text-[15px] leading-[19px] font-inter-semibold-20 text-gray-950')}>
          {name}
        </Text>
        {inboxName ? (
          <View style={tailwind.style('flex-row items-center gap-1')}>
            {channelIcon ? <Icon icon={channelIcon} size={12} /> : null}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_FONT_SCALE}
              style={tailwind.style(
                'flex-shrink text-[12px] leading-[16px] font-inter-normal-20 text-gray-800',
              )}>
              {inboxName}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
};
