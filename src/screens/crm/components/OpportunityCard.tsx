import { useTailwind } from '@/theme/useTailwind';
import React, { type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { isSaleLocked } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { formatMoney, opportunityDetailLine, primaryConversation, waitingClock } from '../crmModel';
import { initialsOf, shortStamp } from '../opportunityFace';
import type { CrmOpportunity } from '../crmTypes';
import { CalendarIcon, EyeIcon, LockIcon, MoreIcon, SparkIcon } from './crmIcons';
import { OpportunityAvatar } from './OpportunityParts';
import { CRM_TONES, ScalePressable } from './crmUi';

const LABEL_LIMIT = 2;
const OWNER_SIZE = 22;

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

const Chip = ({
  label,
  color,
  background,
  icon,
}: {
  label: string;
  color: string;
  background: string;
  icon?: ReactNode;
}) => {
  const tailwind = useTailwind();
  return (
    <View
      style={[
        tailwind.style('flex-row items-center h-[26px] px-2.5 rounded-full max-w-full'),
        { backgroundColor: background },
      ]}>
      {icon ? <View style={tailwind.style('mr-1.5')}>{icon}</View> : null}
      <Text
        numberOfLines={1}
        style={[tailwind.style('text-xs font-inter-medium-24 shrink'), { color }]}>
        {label}
      </Text>
    </View>
  );
};

export const OpportunityCard = ({
  opportunity,
  now,
  onPress,
  onActions,
  onPeek,
  locale,
  isAdmin = false,
}: {
  opportunity: CrmOpportunity;
  now: Date;
  onPress: () => void;
  onActions?: () => void;
  onPeek?: () => void;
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
  const name = opportunity.name || i18n.t('CRM.NO_NAME');
  const stamp = shortStamp(opportunity.createdAt, locale);
  const title = opportunity.title && opportunity.title !== name ? opportunity.title : '';
  const subtitle = stamp || title;
  const meta = [stamp ? title : '', detail].filter(Boolean).join(' · ');
  const ownerLabel = [
    owner || (isAdmin ? i18n.t('CRM.NO_ASSIGNEE') : ''),
    isAdmin ? conversation?.teamName : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const showPeek = Boolean(conversation?.displayId && onPeek);
  const hasChips = Boolean(
    wait ||
      conversation?.botName ||
      conversation?.status === 'resolved' ||
      won ||
      opportunity.nextScheduledActionAt ||
      opportunity.contactDeleted ||
      opportunity.labels.length ||
      opportunity.reimported,
  );
  const labelInk = palette.isDark ? palette.ink : '#444444';
  const footerLine = palette.isDark ? palette.hairline : '#F0F0F3';

  return (
    <ScalePressable
      testID="crm-opportunity"
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      onLongPress={onActions}
      style={[
        tailwind.style('mx-4 mb-3 rounded-[20px] px-3.5 pt-3.5 pb-2.5'),
        {
          backgroundColor: palette.canvas,
          borderColor: palette.isDark ? palette.hairline : '#ECECF0',
          borderWidth: 1,
          shadowColor: '#101828',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: palette.isDark ? 0 : 0.05,
          shadowRadius: 8,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center')}>
        <OpportunityAvatar
          name={name}
          seed={opportunity.id}
          size={40}
          style={tailwind.style('mr-3')}
        />
        <View style={tailwind.style('flex-1 min-w-0')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
            {name}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-cxs font-inter-normal-20 mt-px'),
                { color: palette.muted },
              ]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onActions ? (
          <Pressable
            testID="crm-opportunity-actions"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.ACTIONS')}
            onPress={onActions}
            style={tailwind.style('w-10 h-10 items-center justify-center')}>
            <MoreIcon color={palette.muted} />
          </Pressable>
        ) : null}
      </View>

      {meta || money ? (
        <View style={tailwind.style('flex-row items-center mt-3')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('flex-1 text-cxs font-inter-normal-20'),
              { color: palette.muted },
            ]}>
            {meta}
          </Text>
          {money ? (
            <Text
              style={[
                tailwind.style('text-sm font-inter-semibold-20 ml-2'),
                { color: palette.ink, fontVariant: ['tabular-nums'] },
              ]}>
              {money}
            </Text>
          ) : null}
        </View>
      ) : null}

      {hasChips ? (
        <View style={tailwind.style('flex-row flex-wrap gap-1.5 mt-3')}>
          {wait ? (
            <Chip
              label={i18n.t('CRM.AWAITING', { duration: wait })}
              color={clock?.alert ? CRM_TONES.error : CRM_TONES.warning}
              background={clock?.alert ? CRM_TONES.errorTint : CRM_TONES.warningTint}
            />
          ) : null}
          {conversation?.botName ? (
            <Chip
              label={i18n.t('CRM.BOT_REPLIED')}
              color={CRM_TONES.violet}
              background={CRM_TONES.violetTint}
              icon={<SparkIcon color={CRM_TONES.violet} size={12} />}
            />
          ) : null}
          {conversation?.status === 'resolved' ? (
            <Chip
              label={i18n.t('CRM.RESOLVED')}
              color={CRM_TONES.success}
              background={CRM_TONES.successTint}
              icon={
                <View
                  style={[
                    tailwind.style('w-1.5 h-1.5 rounded-full'),
                    { backgroundColor: CRM_TONES.success },
                  ]}
                />
              }
            />
          ) : null}
          {won ? (
            <Chip
              label={i18n.t('CRM.SALE_DONE')}
              color={CRM_TONES.success}
              background={CRM_TONES.successTint}
              icon={locked ? <LockIcon color={CRM_TONES.success} size={12} /> : undefined}
            />
          ) : null}
          {opportunity.nextScheduledActionAt ? (
            <Chip
              label={shortStamp(opportunity.nextScheduledActionAt, locale)}
              color={palette.ink}
              background={palette.field}
              icon={<CalendarIcon color={palette.muted} size={12} />}
            />
          ) : null}
          {opportunity.contactDeleted ? (
            <Chip
              label={i18n.t('CRM.CONTACT_DELETED')}
              color={CRM_TONES.error}
              background={CRM_TONES.errorTint}
            />
          ) : null}
          {opportunity.labels.slice(0, LABEL_LIMIT).map(label => (
            <Chip
              key={String(label.id)}
              label={label.title}
              color={labelInk}
              background={palette.field}
            />
          ))}
          {opportunity.reimported ? (
            <Chip
              label={i18n.t('CRM.REIMPORTED')}
              color={CRM_TONES.info}
              background={CRM_TONES.infoTint}
            />
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          tailwind.style('flex-row items-center justify-between mt-3 pt-2'),
          { borderTopWidth: 1, borderTopColor: footerLine },
        ]}>
        {ownerLabel ? (
          <View style={tailwind.style('flex-1 flex-row items-center min-w-0 mr-2')}>
            {owner ? (
              <View
                style={[
                  tailwind.style('rounded-full items-center justify-center mr-2'),
                  {
                    width: OWNER_SIZE,
                    height: OWNER_SIZE,
                    backgroundColor: palette.ink,
                  },
                ]}>
                <Text
                  style={[
                    tailwind.style('text-[10px] font-inter-semibold-20'),
                    { color: palette.canvas },
                  ]}>
                  {initialsOf(owner).slice(0, 1)}
                </Text>
              </View>
            ) : null}
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('flex-1 text-cxs font-inter-normal-20'),
                { color: palette.muted },
              ]}>
              {ownerLabel}
            </Text>
          </View>
        ) : (
          <View style={tailwind.style('flex-1')} />
        )}
        <View style={tailwind.style('flex-row items-center')}>
          {showPeek ? (
            <Pressable
              testID="crm-peek"
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.PEEK')}
              onPress={onPeek}
              style={tailwind.style('w-11 h-11 items-center justify-center')}>
              <EyeIcon color={palette.ink} size={20} />
            </Pressable>
          ) : null}
          <Pressable
            testID="crm-open-opportunity"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.OPEN_OPPORTUNITY')}
            onPress={onPress}
            style={({ pressed }) => [
              tailwind.style('h-9 px-[18px] rounded-full items-center justify-center'),
              { backgroundColor: CRM_TONES.neon, opacity: pressed ? 0.86 : 1 },
            ]}>
            <Text
              style={[
                tailwind.style('text-sm font-inter-semibold-20'),
                { color: CRM_TONES.neonInk },
              ]}>
              {i18n.t('CRM.OPEN_CHAT')}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScalePressable>
  );
};
