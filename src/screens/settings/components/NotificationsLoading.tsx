import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';

import { Skeleton, SkeletonGroup } from '@/components-next/skeleton';

const LOADING_ROW_COUNT = 3;
const LOADING_ROW_HEIGHT = 22;

export function NotificationsLoading() {
  const tailwind = useTailwind();
  return (
    <SkeletonGroup>
      <Animated.View style={tailwind.style('mx-4 rounded-[13px] bg-white overflow-hidden')}>
        {Array.from({ length: LOADING_ROW_COUNT }, (_, index) => (
          <Animated.View key={String(index)} style={tailwind.style('px-4 py-3')}>
            <Skeleton width="55%" height={LOADING_ROW_HEIGHT} />
          </Animated.View>
        ))}
      </Animated.View>
    </SkeletonGroup>
  );
}
