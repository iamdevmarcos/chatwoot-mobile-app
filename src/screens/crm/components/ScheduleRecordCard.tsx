import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import {
  isAppointmentRecord,
  scheduleBadgeKind,
  scheduleRecordPlace,
  scheduleRecordTitle,
  scheduleTimeLabel,
  type ScheduleBadge,
} from '../scheduleModule';
import type { ScheduleRecord } from '../crmTypes';
import { AlertIcon, CalendarIcon, ChatIcon, CheckIcon, ClockIcon } from './crmIcons';
import { OpportunityAvatar } from './OpportunityParts';

const LATE = '#B42318';
const LATE_DARK = '#FCA5A5';
const CARD_LINE = '#ECECF0';
const FOOT_LINE = '#F0F0F3';

const BADGE: Record<
  Exclude<ScheduleBadge, 'other'>,
  { background: string; color: string; darkBackground: string; darkColor: string }
> = {
  completed: {
    background: '#E3F4E8',
    color: '#176B34',
    darkBackground: 'rgba(23, 107, 52, 0.28)',
    darkColor: '#86EFAC',
  },
  pending: {
    background: '#FEF3C7',
    color: '#92400E',
    darkBackground: 'rgba(146, 64, 14, 0.32)',
    darkColor: '#FCD34D',
  },
  overdue: {
    background: '#FEE4E2',
    color: LATE,
    darkBackground: 'rgba(180, 35, 24, 0.32)',
    darkColor: LATE_DARK,
  },
  failed: {
    background: '#FEE4E2',
    color: LATE,
    darkBackground: 'rgba(180, 35, 24, 0.32)',
    darkColor: LATE_DARK,
  },
  processing: {
    background: '#E0F2FE',
    color: '#075985',
    darkBackground: 'rgba(7, 89, 133, 0.32)',
    darkColor: '#7DD3FC',
  },
  cancelled: {
    background: '#F2F2F7',
    color: '#5C5F66',
    darkBackground: 'rgba(255, 255, 255, 0.08)',
    darkColor: '#C7C7CC',
  },
};

export const scheduleBadgeLabel = (kind: ScheduleBadge, status: string) => {
  if (kind === 'completed') return i18n.t('CRM.STATUS_COMPLETED');
  if (kind === 'pending') return i18n.t('CRM.STATUS_PENDING');
  if (kind === 'overdue') return i18n.t('CRM.STATUS_OVERDUE');
  if (kind === 'failed') return i18n.t('CRM.STATUS_FAILED');
  if (kind === 'processing') return i18n.t('CRM.STATUS_PROCESSING');
  if (kind === 'cancelled') return i18n.t('CRM.STATUS_CANCELLED');
  return status;
};

const BadgeIcon = ({ kind, color }: { kind: ScheduleBadge; color: string }) => {
  if (kind === 'completed') return <CheckIcon color={color} size={13} />;
  if (kind === 'failed') return <AlertIcon color={color} size={13} />;
  if (kind === 'cancelled' || kind === 'other') return null;
  return <ClockIcon color={color} size={13} />;
};

export const ScheduleStatusBadge = ({ record, now }: { record: ScheduleRecord; now: Date }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const kind = scheduleBadgeKind(record, now);
  const tone = kind === 'other' ? null : BADGE[kind];
  const badgeColor = tone ? (palette.isDark ? tone.darkColor : tone.color) : palette.ink;
  const badgeFill = tone ? (palette.isDark ? tone.darkBackground : tone.background) : palette.field;
  return (
    <View
      testID="crm-schedule-badge"
      style={[
        tailwind.style('flex-row items-center'),
        {
          height: 26,
          borderRadius: 13,
          paddingHorizontal: 10,
          backgroundColor: badgeFill,
          flexShrink: 0,
        },
      ]}>
      <BadgeIcon kind={kind} color={badgeColor} />
      <Text
        numberOfLines={1}
        style={[
          tailwind.style('text-xs font-inter-semibold-20'),
          { color: badgeColor, marginLeft: kind === 'cancelled' || kind === 'other' ? 0 : 4 },
        ]}>
        {scheduleBadgeLabel(kind, record.status)}
      </Text>
    </View>
  );
};

export const ScheduleRecordCard = ({
  record,
  now,
  onOpen,
}: {
  record: ScheduleRecord;
  now: Date;
  onOpen: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const kind = scheduleBadgeKind(record, now);
  const late = kind === 'overdue' || kind === 'failed';
  const timeColor = late ? (palette.isDark ? LATE_DARK : LATE) : palette.muted;
  const title = scheduleRecordTitle(record);
  const place = scheduleRecordPlace(record);
  const name = record.opportunity.contactName.trim() || i18n.t('CRM.NO_NAME');
  const owner = record.opportunity.assigneeName.trim() || i18n.t('CRM.NO_ASSIGNEE');
  const appointment = isAppointmentRecord(record);

  return (
    <Pressable
      testID="crm-schedule-card"
      accessibilityRole="button"
      onPress={onOpen}
      style={[
        tailwind.style('mx-4 mb-2.5'),
        {
          borderRadius: 20,
          padding: 14,
          backgroundColor: palette.canvas,
          borderWidth: 1,
          borderColor: palette.isDark ? palette.hairline : CARD_LINE,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center')}>
        <OpportunityAvatar name={name} seed={record.opportunityId || record.id} size={40} />
        <View style={tailwind.style('flex-1 min-w-0 mx-3')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
            {name}
          </Text>
          {title ? (
            <View style={tailwind.style('flex-row items-center mt-px')}>
              {appointment ? (
                <CalendarIcon color={palette.muted} size={14} />
              ) : (
                <ChatIcon color={palette.muted} size={14} />
              )}
              <Text
                numberOfLines={1}
                style={[
                  tailwind.style('flex-1 text-sm font-inter-normal-20 ml-1'),
                  { color: palette.isDark ? palette.muted : '#333333' },
                ]}>
                {title}
              </Text>
            </View>
          ) : null}
        </View>
        <ScheduleStatusBadge record={record} now={now} />
      </View>
      {record.kind === 'message' && record.failureReason ? (
        <Text
          numberOfLines={2}
          style={[
            tailwind.style('text-[13px] font-inter-normal-20 mt-2'),
            { color: palette.isDark ? LATE_DARK : LATE },
          ]}>
          {record.failureReason}
        </Text>
      ) : null}
      {place ? (
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('text-[13px] font-inter-normal-20 mt-2.5'),
            { color: palette.muted },
          ]}>
          {place}
        </Text>
      ) : null}
      <View
        style={[
          tailwind.style('flex-row items-center mt-3 pt-2.5'),
          {
            borderTopWidth: 1,
            borderTopColor: palette.isDark ? palette.hairline : FOOT_LINE,
            minHeight: 32,
          },
        ]}>
        <ClockIcon color={timeColor} size={14} />
        <Text
          style={[tailwind.style('text-[13px] font-inter-medium-24 ml-1'), { color: timeColor }]}>
          {scheduleTimeLabel(record)}
        </Text>
        <View style={tailwind.style('flex-1')} />
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('text-[13px] font-inter-normal-20 ml-2'),
            { color: palette.muted },
          ]}>
          {owner}
        </Text>
      </View>
    </Pressable>
  );
};
