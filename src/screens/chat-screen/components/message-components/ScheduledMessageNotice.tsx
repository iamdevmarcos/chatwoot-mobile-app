import React from 'react';
import { Text } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTailwind } from '@/theme/useTailwind';
import { ORIENTATION } from '@/constants';
import i18n from '@/i18n';

type ScheduledMessageNoticeProps = {
  orientation: string;
};

export const ScheduledMessageNotice = ({ orientation }: ScheduledMessageNoticeProps) => {
  const tailwind = useTailwind();

  return (
    <Animated.View
      style={tailwind.style(
        'flex flex-row items-center pt-1',
        orientation === ORIENTATION.RIGHT ? 'justify-end' : 'justify-start',
      )}>
      <Text
        style={tailwind.style(
          'text-xs text-gray-900 font-inter-420-20 tracking-[0.32px] leading-[16px] text-right',
        )}>
        {i18n.t('CONVERSATION.MESSAGE_SCHEDULED')}
      </Text>
    </Animated.View>
  );
};
