import React from 'react';
import { View } from 'react-native';

import { Skeleton, SkeletonGroup } from './Skeleton';
import { BUBBLE_RADIUS, BUBBLE_TAIL_RADIUS, MESSAGE_SKELETON_BARS } from './skeletonLayout';

const MESSAGE_GUTTER = 16;
const MESSAGE_GAP = 10;

export const MessageListSkeleton = () => {
  return (
    <SkeletonGroup
      surface="chat"
      style={{
        flex: 1,
        justifyContent: 'flex-end',
        paddingHorizontal: MESSAGE_GUTTER,
        paddingBottom: MESSAGE_GUTTER,
        gap: MESSAGE_GAP,
      }}>
      {MESSAGE_SKELETON_BARS.map((bar, index) => {
        const onRight = bar.align === 'right';
        return (
          <View key={index} style={{ alignItems: onRight ? 'flex-end' : 'flex-start' }}>
            <Skeleton
              width={bar.width}
              height={bar.height}
              radius={BUBBLE_RADIUS}
              style={
                onRight
                  ? { borderBottomRightRadius: BUBBLE_TAIL_RADIUS }
                  : { borderBottomLeftRadius: BUBBLE_TAIL_RADIUS }
              }
            />
          </View>
        );
      })}
    </SkeletonGroup>
  );
};
