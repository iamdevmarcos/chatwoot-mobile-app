import { useTailwind } from '@/theme/useTailwind';
import React, { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components-next';
import { CaretRight } from '@/svg-icons';

type ConversationActionRowProps = {
  leading: ReactNode;
  title: string;
  action: string;
  onPress: () => void;
  capitalize?: boolean;
  divider?: boolean;
  roundedClassName?: string;
};

export const ConversationActionRow = ({
  leading,
  title,
  action,
  onPress,
  capitalize = false,
  divider = false,
  roundedClassName = '',
}: ConversationActionRowProps) => {
  const tailwind = useTailwind();
  const caret = tailwind.isDark ? (tailwind.color('text-gray-900') as string) : '#6F6F6F';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [tailwind.style(pressed ? 'bg-gray-100' : '', roundedClassName)]}>
      <View style={tailwind.style('flex-row items-center pl-3')}>
        <View style={tailwind.style('w-7 items-center justify-center')}>{leading}</View>
        <View
          style={tailwind.style(
            'flex-1 min-w-0 ml-[10px] py-3 pr-3',
            divider ? 'border-b-[1px] border-b-blackA-A3' : '',
          )}>
          <View style={tailwind.style('flex-row items-center')}>
            <View style={tailwind.style('flex-1 min-w-0 mr-2')}>
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                style={tailwind.style(
                  'text-base font-inter-420-20 leading-[22px] tracking-[0.16px] text-gray-950',
                  capitalize ? 'capitalize' : '',
                )}>
                {title}
              </Text>
              <Text
                numberOfLines={1}
                style={tailwind.style(
                  'text-base font-inter-normal-20 leading-[22px] tracking-[0.16px] text-gray-900 mt-0.5',
                )}>
                {action}
              </Text>
            </View>
            <Icon icon={<CaretRight stroke={caret} />} size={20} />
          </View>
        </View>
      </View>
    </Pressable>
  );
};
