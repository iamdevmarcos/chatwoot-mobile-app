import React from 'react';
import { Text, View } from 'react-native';

import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { conversationToChatsRow } from '@/screens/chats/conversationToChatsRow';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { ListMessagePreview } from '@/screens/chats/ListMessagePreview';
import { CRM_TONES, ScalePressable } from '@/screens/crm/components/crmUi';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { useTailwind } from '@/theme/useTailwind';
import type { Conversation, ConversationStatus } from '@/types';

type Badge = { background: string; ink: string };

const STATUS_BADGE: Partial<Record<ConversationStatus, Badge>> = {
  open: { background: CRM_TONES.successTint, ink: CRM_TONES.success },
  pending: { background: CRM_TONES.warningTint, ink: CRM_TONES.warning },
  snoozed: { background: CRM_TONES.infoTint, ink: CRM_TONES.info },
};

const DARK_INK: Partial<Record<ConversationStatus, string>> = {
  open: '#86EFAC',
  pending: '#FDBA74',
  snoozed: '#93C5FD',
};

export const ContactConversationCard = ({
  conversation,
  current = false,
  onPress,
}: {
  conversation: Conversation;
  current?: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const inbox = useAppSelector(state => selectInboxById(state, conversation.inboxId));
  const row = conversationToChatsRow(conversation, inbox);
  const badge = STATUS_BADGE[conversation.status] ?? {
    background: palette.field,
    ink: palette.ink,
  };
  const badgeInk = (palette.isDark && DARK_INK[conversation.status]) || badge.ink;
  const inboxName = row.inbox?.name ?? i18n.t('SIDE_PANEL.CONVERSATION');
  return (
    <ScalePressable
      testID={`contact-conversation-${conversation.id}`}
      accessibilityRole="button"
      accessibilityLabel={i18n.t('CONTACT_PAGE.OPEN_CONVERSATION', {
        inbox: inboxName,
        id: conversation.id,
      })}
      onPress={onPress}
      style={[
        tailwind.style('rounded-[20px] p-3.5 mb-2.5'),
        {
          borderWidth: 1,
          borderColor: current ? 'transparent' : palette.hairline,
          backgroundColor: current ? CRM_TONES.successTint : palette.canvas,
        },
      ]}>
      <View style={tailwind.style('flex-row items-center')}>
        {row.inbox ? (
          <FilterChannelIcon channelType={row.inbox.channelType} medium={row.inbox.medium} />
        ) : null}
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('flex-1 text-md font-inter-semibold-20 mx-2'),
            { color: palette.ink },
          ]}>
          {inboxName}
        </Text>
        <Text style={[tailwind.style('text-cxs font-inter-normal-20'), { color: palette.muted }]}>
          {row.timeLabel}
        </Text>
      </View>
      <View style={tailwind.style('flex-row my-2')}>
        <ListMessagePreview message={row.lastMessage} fallback={row.preview} />
      </View>
      <View style={tailwind.style('flex-row items-center')}>
        <View
          style={[
            tailwind.style('h-6 px-2.5 rounded-full justify-center'),
            { backgroundColor: badge.background },
          ]}>
          <Text style={[tailwind.style('text-xs font-inter-semibold-20'), { color: badgeInk }]}>
            {i18n.t(`CONTACT_PAGE.STATUS.${conversation.status.toUpperCase()}`)}
          </Text>
        </View>
        <Text
          style={[tailwind.style('text-cxs font-inter-normal-20 mx-2'), { color: palette.muted }]}>
          #{conversation.id}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            tailwind.style('flex-1 text-cxs font-inter-normal-20 text-right'),
            { color: palette.muted },
          ]}>
          {row.assigneeName ?? i18n.t('CONTACT_PAGE.NO_AGENT')}
        </Text>
      </View>
    </ScalePressable>
  );
};
