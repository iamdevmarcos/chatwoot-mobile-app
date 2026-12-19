import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { formatStamp, isSaleLocked } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { formatMoney, opportunityDetailLine, primaryConversation, waitingClock } from '../crmModel';
import type { CrmOpportunity } from '../crmTypes';
import { CalendarIcon, EyeIcon, LockIcon, MoreIcon, SparkIcon } from './crmIcons';
import { Badge, CRM_TONES, ScalePressable } from './crmUi';

const LABEL_LIMIT = 2;
const HIT_SLOP = 8;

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
  onActions,
  onPeek,
  onOpenConversation,
  locale,
  isAdmin = false,
}: {
  opportunity: CrmOpportunity;
  now: Date;
  onPress: () => void;
  onActions?: () => void;
  onPeek?: () => void;
  onOpenConversation?: () => void;
  locale: string;
  isAdmin?: boolean;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const clock = waitingClock(opportunity, now);
  const detail = opportunityDetailLine(opportunity);
  const money = formatMoney(opportunity.value, opportunity.currency, locale);
  const wait = waitingText(opportunity, now);
  const conversation = primaryConversation(opportunity);
  const owner = conversation?.assigneeName || opportunity.assigneeName;
  const won = opportunity.status === 'won';
  const locked = won && isSaleLocked(opportunity, isAdmin);
  const hasBadges =
    opportunity.contactDeleted || opportunity.reimported || opportunity.labels.length > 0;

  return (
    <ScalePressable
      testID="crm-opportunity"
      accessibilityRole="button"
      accessibilityLabel={opportunity.name || i18n.t('CRM.NO_NAME')}
      onPress={onPress}
      onLongPress={onActions}
      style={[
        tailwind.style('mx-4 mb-2 rounded-2xl px-3.5 pt-3 pb-2.5'),
        { backgroundColor: palette.canvas, borderColor: palette.hairline, borderWidth: 1 },
      ]}>
      <View style={tailwind.style('flex-row items-start')}>
        <View style={tailwind.style('flex-1 pr-2')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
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
        {onActions ? (
          <Pressable
            testID="crm-opportunity-actions"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.ACTIONS')}
            hitSlop={HIT_SLOP}
            onPress={onActions}
            style={tailwind.style('w-9 h-9 -mr-2 -mt-1.5 items-center justify-center')}>
            <MoreIcon color={palette.subtle} />
          </Pressable>
        ) : null}
      </View>

      {detail || money ? (
        <View style={tailwind.style('flex-row items-center mt-2')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('flex-1 text-xs font-inter-normal-20'),
              { color: palette.muted },
            ]}>
            {detail}
          </Text>
          {money ? (
            <Text
              style={[
                tailwind.style('text-sm font-inter-semibold-20 ml-2'),
                { color: palette.ink },
              ]}>
              {money}
            </Text>
          ) : null}
        </View>
      ) : null}

      {hasBadges ? (
        <View style={tailwind.style('flex-row flex-wrap mt-2')}>
          {opportunity.contactDeleted ? (
            <Badge
              label={i18n.t('CRM.CONTACT_DELETED')}
              color={CRM_TONES.error}
              background={CRM_TONES.errorTint}
            />
          ) : null}
          {opportunity.labels.slice(0, LABEL_LIMIT).map(label => (
            <Badge
              key={String(label.id)}
              label={label.title}
              color={palette.ink}
              background={palette.mist}
            />
          ))}
          {opportunity.reimported ? (
            <Badge
              label={i18n.t('CRM.REIMPORTED')}
              color={CRM_TONES.info}
              background={CRM_TONES.infoTint}
            />
          ) : null}
        </View>
      ) : null}

      <View style={tailwind.style('flex-row flex-wrap items-center mt-2')}>
        {wait ? (
          <Badge
            label={i18n.t('CRM.AWAITING', { duration: wait })}
            color={clock?.alert ? CRM_TONES.error : CRM_TONES.warning}
            background={clock?.alert ? CRM_TONES.errorTint : CRM_TONES.warningTint}
          />
        ) : opportunity.createdAt ? (
          <Text
            style={[
              tailwind.style('text-xs font-inter-normal-20 mr-2 mb-1.5'),
              { color: palette.subtle },
            ]}>
            {formatStamp(opportunity.createdAt)}
          </Text>
        ) : null}
        {opportunity.nextScheduledActionAt ? (
          <Badge
            label={formatStamp(opportunity.nextScheduledActionAt)}
            color={palette.ink}
            background={palette.mist}
            icon={<CalendarIcon color={palette.muted} size={12} />}
          />
        ) : null}
        {conversation?.botName ? (
          <Badge
            label={i18n.t('CRM.BOT_REPLIED')}
            color={CRM_TONES.violet}
            background={CRM_TONES.violetTint}
            icon={<SparkIcon color={CRM_TONES.violet} size={11} />}
          />
        ) : null}
        {conversation?.status === 'resolved' ? (
          <Badge
            label={i18n.t('CRM.RESOLVED')}
            color={CRM_TONES.success}
            background={CRM_TONES.successTint}
          />
        ) : null}
        {won ? (
          <Badge
            label={i18n.t('CRM.SALE_DONE')}
            color={CRM_TONES.success}
            background={CRM_TONES.successTint}
            icon={locked ? <LockIcon color={CRM_TONES.success} size={12} /> : undefined}
          />
        ) : null}
      </View>

      {isAdmin ? (
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('text-xs font-inter-normal-20 mt-0.5'),
            { color: palette.subtle },
          ]}>
          {[owner || i18n.t('CRM.NO_ASSIGNEE'), conversation?.teamName].filter(Boolean).join(' · ')}
        </Text>
      ) : null}

      {conversation?.displayId ? (
        <View style={tailwind.style('flex-row items-center justify-end mt-2')}>
          <Pressable
            testID="crm-peek"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.PEEK')}
            hitSlop={HIT_SLOP}
            onPress={onPeek}
            style={tailwind.style('w-9 h-9 items-center justify-center')}>
            <EyeIcon color={palette.muted} size={18} />
          </Pressable>
          <Pressable
            testID="crm-open-chat"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.CONVERSATION')}
            hitSlop={HIT_SLOP}
            onPress={onOpenConversation}
            style={[
              tailwind.style('h-8 px-3 rounded-full items-center justify-center'),
              { backgroundColor: palette.field },
            ]}>
            <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
              {i18n.t('CRM.OPEN_CHAT')}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </ScalePressable>
  );
};
