import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import {
  scheduleActionLabel,
  scheduleBadgeKind,
  scheduleCanAct,
  scheduleClock,
  schedulePlace,
  type ScheduleBadge,
} from '../scheduleBoard';
import type { ScheduledActionItem } from '../crmTypes';
import { AlertIcon, CheckIcon, ClockIcon } from './crmIcons';
import { OpportunityAvatar } from './OpportunityParts';

const LATE = '#B42318';
const LATE_DARK = '#FCA5A5';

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

const badgeLabel = (kind: ScheduleBadge, status: string) => {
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

export const ScheduleActionCard = ({
  action,
  now,
  busy,
  onOpen,
  onRun,
  onCancel,
}: {
  action: ScheduledActionItem;
  now: Date;
  busy: boolean;
  onOpen: () => void;
  onRun: () => void;
  onCancel: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const kind = scheduleBadgeKind(action, now);
  const tone = kind === 'other' ? null : BADGE[kind];
  const badgeColor = tone ? (palette.isDark ? tone.darkColor : tone.color) : palette.ink;
  const badgeFill = tone ? (palette.isDark ? tone.darkBackground : tone.background) : palette.field;
  const late = kind === 'overdue' || kind === 'failed';
  const timeColor = late ? (palette.isDark ? LATE_DARK : LATE) : palette.muted;
  const label = scheduleActionLabel(action);
  const place = schedulePlace(action);
  const name = action.contactName.trim() || i18n.t('CRM.NO_NAME');
  const canAct = scheduleCanAct(action.status);
  const runLabel = kind === 'failed' ? i18n.t('CRM.RETRY') : i18n.t('CRM.SCHEDULE_RUN');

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
          borderColor: palette.isDark ? palette.hairline : '#ECECF0',
          shadowColor: '#101828',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: palette.isDark ? 0 : 0.05,
          shadowRadius: 8,
          elevation: palette.isDark ? 0 : 1,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center')}>
        <OpportunityAvatar name={name} seed={action.opportunityId || action.id} size={40} />
        <View style={tailwind.style('flex-1 min-w-0 mx-3')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
            {name}
          </Text>
          {label ? (
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-sm font-inter-normal-20 mt-px'),
                { color: palette.isDark ? palette.muted : '#333333' },
              ]}>
              {label}
            </Text>
          ) : null}
        </View>
        <View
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
            {badgeLabel(kind, action.status)}
          </Text>
        </View>
      </View>
      {action.failureReason ? (
        <Text
          numberOfLines={2}
          style={[
            tailwind.style('text-[13px] font-inter-normal-20 mt-2'),
            { color: palette.isDark ? LATE_DARK : LATE },
          ]}>
          {action.failureReason}
        </Text>
      ) : null}
      <View
        style={[
          tailwind.style('flex-row items-center mt-3 pt-2.5'),
          {
            borderTopWidth: 1,
            borderTopColor: palette.isDark ? palette.hairline : '#F0F0F3',
            minHeight: 32,
          },
        ]}>
        <ClockIcon color={timeColor} size={14} />
        <Text
          style={[tailwind.style('text-[13px] font-inter-medium-24 ml-1'), { color: timeColor }]}>
          {scheduleClock(action.scheduledAt)}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('flex-1 min-w-0 text-[13px] font-inter-normal-20 ml-1.5'),
            { color: palette.muted },
          ]}>
          {place ? `· ${place}` : ''}
        </Text>
        {canAct ? (
          <Pressable
            testID={`crm-schedule-cancel-${action.id}`}
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.CANCEL_ACTION')}
            disabled={busy}
            hitSlop={6}
            onPress={onCancel}
            style={tailwind.style('ml-2')}>
            <Text
              style={[
                tailwind.style('text-[13px] font-inter-medium-24'),
                { color: palette.muted, opacity: busy ? 0.4 : 1 },
              ]}>
              {i18n.t('CRM.CANCEL')}
            </Text>
          </Pressable>
        ) : null}
        {canAct ? (
          <Pressable
            testID={`crm-schedule-run-${action.id}`}
            accessibilityRole="button"
            accessibilityLabel={kind === 'failed' ? i18n.t('CRM.RETRY') : i18n.t('CRM.EXECUTE')}
            disabled={busy}
            onPress={onRun}
            style={[
              tailwind.style('ml-2 items-center justify-center'),
              {
                height: 32,
                paddingHorizontal: 12,
                borderRadius: 16,
                backgroundColor: palette.ink,
                opacity: busy ? 0.7 : 1,
              },
            ]}>
            {busy ? (
              <ActivityIndicator color={palette.canvas} size="small" />
            ) : (
              <Text
                style={[
                  tailwind.style('text-[13px] font-inter-semibold-20'),
                  { color: palette.canvas },
                ]}>
                {runLabel}
              </Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
};
