import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { MESSAGE_TYPES } from '@/constants';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { PersonAvatar, useContactThumbnail } from '@/screens/chats/PersonAvatar';
import { ClockIcon } from '@/screens/crm/components/crmIcons';
import { ScalePressable } from '@/screens/crm/components/crmUi';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { getLastMessage } from '@/utils/conversationUtils';
import { getPlainText } from '@/utils/messageFormatterUtils';

import { actionLabel, reasonLabel, snoozeLabel } from '../myDayCopy';
import { snoozeChoices } from '../myDayModel';
import type { MyDayItem, MyDayReason, SnoozeChoice } from '../myDayTypes';

const AVATAR_SIZE = 40;
const BADGE_ICON_SIZE = 13;
const ACTION_HEIGHT = 36;
const TOUCH_SLOP = 4;
const CARD_LINE = '#ECECF0';

const TONES: Record<
  MyDayReason,
  { background: string; color: string; darkBackground: string; darkColor: string }
> = {
  window: {
    background: '#FEE4E2',
    color: '#B42318',
    darkBackground: 'rgba(180, 35, 24, 0.32)',
    darkColor: '#FCA5A5',
  },
  waiting: {
    background: '#FEF3C7',
    color: '#92400E',
    darkBackground: 'rgba(146, 64, 14, 0.32)',
    darkColor: '#FCD34D',
  },
  visit: {
    background: '#E0F2FE',
    color: '#075985',
    darkBackground: 'rgba(7, 89, 133, 0.32)',
    darkColor: '#7DD3FC',
  },
};

const ReasonBadge = ({ reason, label }: { reason: MyDayReason; label: string }) => {
  const tailwind = useTailwind();
  const { isDark } = useChatsPalette();
  const tone = TONES[reason];
  const color = isDark ? tone.darkColor : tone.color;
  return (
    <View
      style={[
        tailwind.style('flex-row items-center shrink-0 h-[26px] px-2.5 rounded-full'),
        { backgroundColor: isDark ? tone.darkBackground : tone.background },
      ]}>
      <ClockIcon color={color} size={BADGE_ICON_SIZE} />
      <Text
        numberOfLines={1}
        style={[tailwind.style('text-xs font-inter-semibold-20 ml-1'), { color }]}>
        {label}
      </Text>
    </View>
  );
};

const InboxName = ({ id, name }: { id: number; name: string }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const inbox = useAppSelector(state => selectInboxById(state, id));
  return (
    <View style={tailwind.style('flex-1 min-w-0 flex-row items-center')}>
      {inbox ? (
        <View style={tailwind.style('mr-1.5')}>
          <FilterChannelIcon channelType={inbox.channelType} medium={inbox.medium ?? ''} />
        </View>
      ) : null}
      <Text
        numberOfLines={1}
        style={[
          tailwind.style('flex-1 text-[13px] font-inter-normal-20'),
          { color: palette.muted },
        ]}>
        {name || inbox?.name}
      </Text>
    </View>
  );
};

const CardButton = ({
  label,
  accessibilityLabel,
  filled = false,
  expanded,
  testID,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  filled?: boolean;
  expanded?: boolean;
  testID: string;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <ScalePressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ expanded }}
      hitSlop={TOUCH_SLOP}
      onPress={onPress}
      style={[
        tailwind.style('px-4 rounded-full items-center justify-center'),
        { height: ACTION_HEIGHT, backgroundColor: filled ? palette.ink : palette.field },
      ]}>
      <Text
        style={[
          tailwind.style('text-sm font-inter-semibold-20'),
          { color: filled ? palette.canvas : palette.ink },
        ]}>
        {label}
      </Text>
    </ScalePressable>
  );
};

export const MyDayCard = ({
  item,
  now,
  onAction,
  onSnooze,
}: {
  item: MyDayItem;
  now: Date;
  onAction: () => void;
  onSnooze: (choice: SnoozeChoice) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [snoozing, setSnoozing] = useState(false);
  const stored = useAppSelector(state => selectConversationById(state, item.conversationId));
  const conversation = stored ?? item.conversation;
  const sender = conversation?.meta?.sender;
  const thumbnail = useContactThumbnail(sender);
  const last = conversation ? getLastMessage(conversation) : null;
  const preview =
    last?.messageType === MESSAGE_TYPES.INCOMING ? getPlainText(last.content ?? '') : '';
  const name = item.name || i18n.t('CRM.NO_NAME');

  return (
    <View
      testID={`my-day-card-${item.conversationId}`}
      style={[
        tailwind.style('p-3.5 rounded-[20px] border'),
        {
          backgroundColor: palette.canvas,
          borderColor: palette.isDark ? palette.hairline : CARD_LINE,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center')}>
        <PersonAvatar
          name={name}
          seed={sender?.id ?? item.conversationId}
          size={AVATAR_SIZE}
          thumbnail={thumbnail}
        />
        <View style={tailwind.style('flex-1 min-w-0 mx-3')}>
          <Text
            numberOfLines={1}
            style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
            {name}
          </Text>
          {item.subject ? (
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('text-sm font-inter-normal-20 mt-px'),
                { color: palette.muted },
              ]}>
              {item.subject}
            </Text>
          ) : null}
        </View>
        <ReasonBadge reason={item.reason} label={reasonLabel(item, now)} />
      </View>
      {preview ? (
        <Text
          numberOfLines={2}
          style={[tailwind.style('text-md font-inter-normal-20 mt-3'), { color: palette.ink }]}>
          {preview}
        </Text>
      ) : null}
      <View
        style={[
          tailwind.style('flex-row items-center mt-3 pt-3 border-t gap-2'),
          { borderTopColor: palette.isDark ? palette.hairline : CARD_LINE },
        ]}>
        <InboxName id={item.inboxId} name={item.inboxName} />
        <CardButton
          testID={`my-day-snooze-${item.conversationId}`}
          label={i18n.t(snoozing ? 'MY_DAY.SNOOZE_CANCEL' : 'MY_DAY.SNOOZE')}
          expanded={snoozing}
          onPress={() => setSnoozing(current => !current)}
        />
        {snoozing ? null : (
          <CardButton
            testID={`my-day-action-${item.conversationId}`}
            label={actionLabel(item.action)}
            accessibilityLabel={`${actionLabel(item.action)}, ${name}`}
            filled
            onPress={onAction}
          />
        )}
      </View>
      {snoozing ? (
        <View style={tailwind.style('flex-row flex-wrap mt-3 gap-2')}>
          {snoozeChoices(now).map(choice => (
            <CardButton
              key={choice}
              testID={`my-day-snooze-${item.conversationId}-${choice}`}
              label={snoozeLabel(choice)}
              filled
              onPress={() => onSnooze(choice)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
};
