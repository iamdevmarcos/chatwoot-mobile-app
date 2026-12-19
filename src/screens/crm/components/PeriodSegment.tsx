import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import type { DashboardPeriod } from '../crmTypes';
import { CRM_TONES } from './crmUi';

export const PeriodSegment = ({
  periods,
  value,
  onChange,
}: {
  periods: DashboardPeriod[];
  value: DashboardPeriod;
  onChange: (period: DashboardPeriod) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        tailwind.style('mx-4 mt-3 flex-row rounded-full p-1'),
        { backgroundColor: palette.field },
      ]}>
      {periods.map(period => {
        const active = period === value;
        return (
          <Pressable
            key={period}
            testID="crm-period"
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={i18n.t(`CRM.PERIOD_${period.toUpperCase()}`)}
            onPress={() => onChange(period)}
            style={[
              tailwind.style('flex-1 h-10 rounded-full items-center justify-center'),
              { backgroundColor: active ? CRM_TONES.neon : 'transparent' },
            ]}>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-sm font-inter-medium-24'),
                { color: active ? CRM_TONES.neonInk : palette.muted },
              ]}>
              {i18n.t(`CRM.PERIOD_SHORT_${period.toUpperCase()}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};
