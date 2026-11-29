import React from 'react';
import { View } from 'react-native';

import type { Channel } from '@/types';
import { getChannelIcon } from '@/utils/getChannelIcon';

const FILTER_CHANNEL_ICON_SIZE = 18;

interface FilterChannelIconProps {
  channelType: Channel;
  medium: string;
}

export function FilterChannelIcon({ channelType, medium }: FilterChannelIconProps) {
  return (
    <View style={{ width: FILTER_CHANNEL_ICON_SIZE, height: FILTER_CHANNEL_ICON_SIZE }}>
      {getChannelIcon(channelType, medium, '')}
    </View>
  );
}
