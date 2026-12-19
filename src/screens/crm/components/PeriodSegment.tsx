import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import type { DashboardPreset } from '../crmTypes';
import { CalendarIcon } from './crmIcons';
import { CRM_TONES } from './crmUi';

const TRACK_HEIGHT = 40;
const TRACK_PADDING = 3;
const SEGMENT_RADIUS = 10;
const PERIOD_FONT_SIZE = 14.5;

export const PeriodSegment = ({
  periods,
  value,
  customActive,
  onChange,
  onCustom,
}: {
  periods: DashboardPreset[];
  value: DashboardPreset | 'custom';
  customActive: boolean;
  onChange: (period: DashboardPreset) => void;
  onCustom: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        tailwind.style('mx-4 mt-3 flex-row items-center'),
        {
          gap: 2,
          height: TRACK_HEIGHT,
          padding: TRACK_PADDING,
          borderRadius: 12,
          backgroundColor: palette.field,
        },
      ]}>
      {periods.map(period => {
        const active = !customActive && period === value;
        return (
          <Pressable
            key={period}
            testID="crm-period"
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={i18n.t(`CRM.PERIOD_${period.toUpperCase()}`)}
            onPress={() => onChange(period)}
            style={{
              flex: period === 'month' ? 1.5 : 1,
              height: '100%',
              borderRadius: SEGMENT_RADIUS,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? CRM_TONES.neon : 'transparent',
            }}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{
                fontSize: PERIOD_FONT_SIZE,
                lineHeight: 20,
                fontFamily: 'Inter-600-20',
                includeFontPadding: false,
                textAlignVertical: 'center',
                color: active ? CRM_TONES.neonInk : palette.muted,
              }}>
              {i18n.t(`CRM.PERIOD_SHORT_${period.toUpperCase()}`)}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        testID="crm-period-custom"
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CRM.PERIOD_CUSTOM')}
        accessibilityState={{ selected: customActive }}
        onPress={onCustom}
        style={{
          width: TRACK_HEIGHT - TRACK_PADDING * 2,
          height: '100%',
          borderRadius: SEGMENT_RADIUS,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: customActive ? CRM_TONES.neon : 'transparent',
        }}>
        <CalendarIcon color={customActive ? CRM_TONES.neonInk : palette.muted} size={18} />
      </Pressable>
    </View>
  );
};
