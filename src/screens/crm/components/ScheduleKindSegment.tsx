import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import type { ScheduleKindFilter } from '../crmTypes';

const KINDS: { id: ScheduleKindFilter; label: string }[] = [
  { id: 'all', label: 'CRM.SCHEDULES_ALL_KINDS' },
  { id: 'messages', label: 'CRM.SCHEDULES_MESSAGES' },
  { id: 'appointments', label: 'CRM.SCHEDULES_APPOINTMENTS' },
];

const TRACK_HEIGHT = 40;
const TRACK_PADDING = 3;
const SEGMENT_RADIUS = 11;

export const ScheduleKindSegment = ({
  value,
  onChange,
}: {
  value: ScheduleKindFilter;
  onChange: (kind: ScheduleKindFilter) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        tailwind.style('mx-4 mt-2 flex-row items-center'),
        {
          height: TRACK_HEIGHT,
          padding: TRACK_PADDING,
          borderRadius: 14,
          backgroundColor: palette.field,
        },
      ]}>
      {KINDS.map(kind => {
        const active = kind.id === value;
        return (
          <Pressable
            key={kind.id}
            testID={`crm-schedule-kind-${kind.id}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(kind.id)}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: SEGMENT_RADIUS,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? palette.canvas : 'transparent',
            }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 14,
                fontFamily: active ? 'Inter-600-20' : 'Inter-400-20',
                color: active ? palette.ink : palette.muted,
              }}>
              {i18n.t(kind.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
