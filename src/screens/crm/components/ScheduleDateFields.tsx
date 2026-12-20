import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';

import { formatScheduleDay, scheduleClock } from '../scheduleModule';
import { ChevronDownIcon } from './crmIcons';

const TIME_WIDTH = 110;

export const ScheduleDateFields = ({
  label,
  value,
  disabled,
  locale,
  onChange,
}: {
  label: string;
  value: Date;
  disabled?: boolean;
  locale: string;
  onChange: (next: Date) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [mode, setMode] = useState<'date' | 'time' | null>(null);
  const fill = palette.isDark ? palette.field : '#F6F6F8';

  const apply = (picked: Date, kind: 'date' | 'time') => {
    const next = new Date(value);
    if (kind === 'date')
      next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    else next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    onChange(next);
  };

  const open = (kind: 'date' | 'time') => {
    if (disabled) return;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value,
        mode: kind,
        onChange: (event, date) => {
          if (event.type === 'set' && date) apply(date, kind);
        },
      });
      return;
    }
    setMode(current => (current === kind ? null : kind));
  };

  return (
    <View>
      <View style={tailwind.style('flex-row')}>
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => open('date')}
          style={[
            tailwind.style('flex-1 px-3.5 justify-center'),
            { minHeight: 56, borderRadius: 14, backgroundColor: fill, opacity: disabled ? 0.6 : 1 },
          ]}>
          <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
            {label}
          </Text>
          <Text
            style={[
              tailwind.style('text-base font-inter-normal-20 mt-0.5'),
              { color: palette.ink },
            ]}>
            {formatScheduleDay(value, locale)}
          </Text>
        </Pressable>
        <View style={{ width: 10 }} />
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => open('time')}
          style={[
            tailwind.style('px-3.5 justify-center flex-row items-center'),
            {
              width: TIME_WIDTH,
              minHeight: 56,
              borderRadius: 14,
              backgroundColor: fill,
              opacity: disabled ? 0.6 : 1,
            },
          ]}>
          <View style={tailwind.style('flex-1')}>
            <Text
              style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
              {i18n.t('CRM.SCHEDULES_TIME')}
            </Text>
            <Text
              style={[
                tailwind.style('text-base font-inter-normal-20 mt-0.5'),
                { color: palette.ink },
              ]}>
              {scheduleClock(value.toISOString())}
            </Text>
          </View>
          {disabled ? null : <ChevronDownIcon color={palette.muted} size={18} />}
        </Pressable>
      </View>
      {mode && Platform.OS === 'ios' ? (
        <DateTimePicker
          value={value}
          mode={mode}
          display={mode === 'date' ? 'inline' : 'spinner'}
          accentColor={palette.check}
          themeVariant={palette.isDark ? 'dark' : 'light'}
          onChange={(_event, date) => {
            if (date) apply(date, mode);
          }}
        />
      ) : null}
    </View>
  );
};
