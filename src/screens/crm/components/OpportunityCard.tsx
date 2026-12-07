import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { formatStamp } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { formatMoney, opportunityDetailLine, waitingClock } from '../crmModel';
import type { CrmOpportunity } from '../crmTypes';

const LABEL_LIMIT = 2;

const waitingText = (opportunity: CrmOpportunity, now: Date) => {
  const clock = waitingClock(opportunity, now);
  if (!clock) return null;
  if (clock.kind === 'days')
    return i18n.t('CRM.WAIT_DAYS', { days: clock.days, hours: clock.hours });
  if (clock.kind === 'hours') {
    return i18n.t('CRM.WAIT_HOURS', { hours: clock.hours, minutes: clock.minutes });
  }
  return i18n.t('CRM.WAIT_MINUTES', { count: clock.minutes });
};

export const OpportunityCard = ({
  opportunity,
  now,
  onPress,
  locale,
}: {
  opportunity: CrmOpportunity;
  now: Date;
  onPress: () => void;
  locale: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const clock = waitingClock(opportunity, now);
  const detail = opportunityDetailLine(opportunity);
  const money = formatMoney(opportunity.value, opportunity.currency, locale);
  const wait = waitingText(opportunity, now);

  return (
    <Pressable
      testID="crm-opportunity"
      accessibilityRole="button"
      accessibilityLabel={opportunity.name || i18n.t('CRM.NO_NAME')}
      onPress={onPress}
      style={[
        tailwind.style('mx-4 mb-2 rounded-2xl overflow-hidden flex-row'),
        { backgroundColor: palette.field },
      ]}>
      <View
        style={[tailwind.style('w-1'), { backgroundColor: opportunity.stage.color || palette.ink }]}
      />
      <View style={tailwind.style('flex-1 px-3 py-3')}>
        <View style={tailwind.style('flex-row items-start')}>
          <View style={tailwind.style('flex-1 pr-3')}>
            <Text
              numberOfLines={1}
              style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
              {opportunity.name || i18n.t('CRM.NO_NAME')}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-sm font-inter-normal-20 mt-0.5'),
                { color: opportunity.title ? palette.muted : palette.subtle },
              ]}>
              {opportunity.title || i18n.t('CRM.NO_TITLE')}
            </Text>
          </View>
          {money ? (
            <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
              {money}
            </Text>
          ) : null}
        </View>
        {detail ? (
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-xs font-inter-normal-20 mt-2'), { color: palette.muted }]}>
            {detail}
          </Text>
        ) : null}
        <View style={tailwind.style('flex-row flex-wrap items-center mt-2')}>
          {wait ? (
            <View
              style={[
                tailwind.style('rounded-full px-2 py-1 mr-2 mb-1'),
                { backgroundColor: clock?.alert ? '#FDECEC' : '#FFF6E5' },
              ]}>
              <Text
                style={[
                  tailwind.style('text-xs font-inter-medium-24'),
                  { color: clock?.alert ? '#B42318' : '#B54708' },
                ]}>
                {wait}
              </Text>
            </View>
          ) : null}
          {opportunity.labels.slice(0, LABEL_LIMIT).map(label => (
            <View
              key={String(label.id)}
              style={[
                tailwind.style('rounded-full px-2 py-1 mr-2 mb-1'),
                { backgroundColor: palette.mist },
              ]}>
              <Text
                style={[tailwind.style('text-xs font-inter-medium-24'), { color: palette.ink }]}>
                {label.title}
              </Text>
            </View>
          ))}
          {opportunity.nextScheduledActionAt ? (
            <Text
              style={[
                tailwind.style('text-xs font-inter-normal-20 mb-1'),
                { color: palette.muted },
              ]}>
              {formatStamp(opportunity.nextScheduledActionAt)}
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};
