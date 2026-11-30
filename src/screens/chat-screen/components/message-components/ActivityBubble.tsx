import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';

import { unixTimestampToReadableTime } from '@/utils/dateTimeUtils';
import { expandTabs } from '@/utils/expandTabs';

type ActivityBubbleProps = {
  text: string;
  timeStamp: number;
};

export const ActivityBubble = (props: ActivityBubbleProps) => {
  const tailwind = useTailwind();
  const { text, timeStamp } = props;
  return (
    <Animated.View style={tailwind.style('items-center py-1 px-8')}>
      <Animated.View style={tailwind.style('bg-white rounded-lg px-2.5 py-1 max-w-full')}>
        <Animated.Text
          style={tailwind.style(
            'text-cxs font-inter-420-20 tracking-[0.16px] leading-[16px] text-center',
            tailwind.isDark ? 'text-gray-900' : 'text-[#667781]',
          )}>
          {expandTabs(text || '')}
        </Animated.Text>
        <Animated.Text
          style={tailwind.style(
            'text-cxs font-inter-420-20 leading-[14px] text-center mt-0.5',
            tailwind.isDark ? 'text-gray-900' : 'text-[#667781]',
          )}>
          {unixTimestampToReadableTime(timeStamp)}
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
};
