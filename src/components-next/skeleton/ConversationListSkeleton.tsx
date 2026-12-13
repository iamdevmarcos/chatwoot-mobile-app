import React from 'react';
import { View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';

import { Skeleton, SkeletonGroup } from './Skeleton';
import {
  CONVERSATION_AVATAR_SIZE,
  CONVERSATION_SKELETON_COUNT,
  conversationSkeletonRow,
} from './skeletonLayout';
import { skeletonTone } from './skeletonTone';

const ROW_GUTTER = 16;
const ROW_GAP = 12;
const TITLE_HEIGHT = 14;
const PREVIEW_HEIGHT = 12;
const TEXT_GAP = 8;
const ROW_PADDING_VERTICAL = 16;
const PILL_RADIUS = 7;
const HAIRLINE_WIDTH = 0.5;

type ConversationListSkeletonProps = {
  count?: number;
};

export const ConversationListSkeleton = ({
  count = CONVERSATION_SKELETON_COUNT,
}: ConversationListSkeletonProps) => {
  const tone = skeletonTone(useTailwind().isDark);
  const rows = Array.from({ length: count }, (_, index) => conversationSkeletonRow(index));

  return (
    <SkeletonGroup>
      {rows.map((row, index) => (
        <View
          key={index}
          style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: ROW_GUTTER }}>
          <Skeleton
            width={CONVERSATION_AVATAR_SIZE}
            height={CONVERSATION_AVATAR_SIZE}
            radius={CONVERSATION_AVATAR_SIZE / 2}
          />
          <View
            style={{
              flex: 1,
              marginLeft: ROW_GAP,
              paddingRight: ROW_GUTTER,
              paddingVertical: ROW_PADDING_VERTICAL,
              gap: TEXT_GAP,
              borderBottomWidth: HAIRLINE_WIDTH,
              borderBottomColor: tone.line,
            }}>
            <Skeleton width={row.titleWidth} height={TITLE_HEIGHT} radius={PILL_RADIUS} />
            <Skeleton width={row.previewWidth} height={PREVIEW_HEIGHT} radius={PILL_RADIUS} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
};
