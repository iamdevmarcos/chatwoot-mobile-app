import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { isoDayFromDate } from '../crmModel';
import { calendarDotColor, calendarMonthDays, weekdayLabels } from '../scheduleModule';
import type { ScheduleRecord } from '../crmTypes';

const DAY_SIZE = 32;
const DAY_RADIUS = DAY_SIZE / 2;
const CELL_HEIGHT = 46;
const DOT = 6;
const DOT_GAP = 1;
const MUTED_DAY = '#8A8D94';
const RANGE_FILL = '#EAF7EC';
const RANGE_FILL_DARK = 'rgba(20, 99, 59, 0.28)';

const rangeTrack = (day: string, start: string, end: string) => {
  if (start === end || day < start || day > end) return null;
  return {
    left: day === start ? '50%' : 0,
    right: day === end ? '50%' : 0,
  } as const;
};

export const ScheduleMonthGrid = ({
  anchor,
  records,
  selectedStart,
  selectedEnd,
  now,
  locale,
  onSelectDay,
}: {
  anchor: Date;
  records: ScheduleRecord[];
  selectedStart: string;
  selectedEnd: string;
  now: Date;
  locale: string;
  onSelectDay: (day: string) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const days = calendarMonthDays(anchor, records);
  const weekdays = weekdayLabels(locale);
  const today = isoDayFromDate(now);
  const rangeFill = palette.isDark ? RANGE_FILL_DARK : RANGE_FILL;

  return (
    <View testID="crm-schedule-calendar" style={tailwind.style('px-4 mt-3')}>
      <View style={tailwind.style('flex-row')}>
        {weekdays.map(label => (
          <Text
            key={label}
            style={[
              tailwind.style('flex-1 text-center text-xs font-inter-medium-24'),
              { color: palette.muted },
            ]}>
            {label}
          </Text>
        ))}
      </View>
      <View
        style={[
          tailwind.style('flex-row flex-wrap mt-1 pb-1.5'),
          {
            borderBottomWidth: 1,
            borderBottomColor: palette.isDark ? palette.hairline : '#ECECF0',
          },
        ]}>
        {days.map(day => {
          const inRange = day.key >= selectedStart && day.key <= selectedEnd;
          const edge = day.key === selectedStart || day.key === selectedEnd;
          const isToday = day.key === today;
          const active = edge || (isToday && selectedStart === selectedEnd);
          const track = rangeTrack(day.key, selectedStart, selectedEnd);
          const dot = calendarDotColor(day.records, now);
          return (
            <Pressable
              key={day.key}
              testID={`crm-schedule-day-${day.key}`}
              accessibilityRole="button"
              accessibilityState={{ selected: inRange }}
              onPress={() => onSelectDay(day.key)}
              style={{
                width: '14.2857%',
                height: CELL_HEIGHT,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <View
                style={{
                  width: '100%',
                  height: DAY_SIZE,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                {track ? (
                  <View
                    testID={`crm-schedule-range-${day.key}`}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: track.left,
                      right: track.right,
                      backgroundColor: rangeFill,
                    }}
                  />
                ) : null}
                <View
                  testID={`crm-schedule-mark-${day.key}`}
                  style={{
                    width: DAY_SIZE,
                    height: DAY_SIZE,
                    borderRadius: DAY_RADIUS,
                    overflow: 'hidden',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? palette.ink : 'transparent',
                  }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontFamily: active ? 'Inter-600-20' : 'Inter-500-24',
                      color: active ? palette.canvas : day.inMonth ? palette.ink : MUTED_DAY,
                    }}>
                    {day.date.getDate()}
                  </Text>
                </View>
              </View>
              <View
                style={{
                  width: DOT,
                  height: DOT,
                  borderRadius: DOT / 2,
                  marginTop: DOT_GAP,
                  backgroundColor: dot || 'transparent',
                }}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
