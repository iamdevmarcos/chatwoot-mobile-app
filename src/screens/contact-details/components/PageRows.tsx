import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { ChevronRightIcon } from '@/screens/crm/components/crmIcons';
import { useTailwind } from '@/theme/useTailwind';

const CHEVRON_SIZE = 18;

type PageRowProps = {
  label?: string;
  value: string;
  valueColor?: string;
  icon?: ReactNode;
  trailing?: ReactNode;
  first?: boolean;
  multiline?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
};

export const RowChevron = () => {
  const palette = useChatsPalette();
  return <ChevronRightIcon color={palette.subtle} size={CHEVRON_SIZE} />;
};

export const PageRow = ({
  label,
  value,
  valueColor,
  icon,
  trailing,
  first = false,
  multiline = false,
  onPress,
  accessibilityLabel,
  testID,
}: PageRowProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [label, value].filter(Boolean).join(', ')}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        tailwind.style('px-3.5'),
        { backgroundColor: pressed ? palette.pressed : 'transparent' },
      ]}>
      <View
        style={[
          tailwind.style('flex-row items-center min-h-[56px] py-2'),
          { borderTopWidth: first ? 0 : 1, borderTopColor: palette.hairline },
        ]}>
        {icon ? <View style={tailwind.style('mr-3')}>{icon}</View> : null}
        <View style={tailwind.style('flex-1 min-w-0 mr-3')}>
          {label ? (
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-xs font-inter-normal-20 mb-0.5'),
                { color: palette.muted },
              ]}>
              {label}
            </Text>
          ) : null}
          <Text
            numberOfLines={multiline ? undefined : 1}
            style={[
              tailwind.style('text-md font-inter-medium-24'),
              { color: valueColor ?? palette.ink },
            ]}>
            {value}
          </Text>
        </View>
        {trailing}
      </View>
    </Pressable>
  );
};

export const EmptyRow = ({
  text,
  action,
  onAction,
}: {
  text: string;
  action?: string;
  onAction?: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('flex-row items-center px-3.5 min-h-[56px]')}>
      <Text
        style={[tailwind.style('flex-1 text-sm font-inter-normal-20'), { color: palette.muted }]}>
        {text}
      </Text>
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          style={tailwind.style('min-h-[44px] justify-center pl-3')}>
          <Text
            style={[tailwind.style('text-sm font-inter-semibold-20'), { color: palette.check }]}>
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};
