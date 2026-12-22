import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { contactPhotoUri } from '@/screens/chats/new-conversation/newConversationModel';
import { FilterChannelIcon } from '@/screens/chats/FilterChannelIcon';
import { ChevronRightIcon } from '@/screens/crm/components/crmIcons';
import { CRM_TONES } from '@/screens/crm/components/crmUi';
import { OpportunityAvatar } from '@/screens/crm/components/OpportunityParts';
import { HighlightedText } from '@/screens/search/components/shared/HighlightedText';
import { selectContactById } from '@/store/contact/contactSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { useTailwind } from '@/theme/useTailwind';
import type { Channel, Contact, Conversation, Message } from '@/types';
import { getPlainText } from '@/utils/messageFormatterUtils';

import { matchesQuery, searchSnippet, searchStamp } from './searchResultModel';

type SearchInbox = { id?: number; name?: string; channelType?: Channel };

type RowProps<Item> = {
  item: Item;
  query: string;
  isFirst: boolean;
  onPress: () => void;
};

const AVATAR_SIZE = 42;
const CHEVRON_SIZE = 18;
const SNIPPET_LINES = 2;

const inboxOf = (item: Conversation | Message) => (item as { inbox?: SearchInbox }).inbox;

const senderPhoto = ({ sender }: Message) => {
  const { thumbnail, avatarUrl } = (sender ?? {}) as {
    thumbnail?: string | null;
    avatarUrl?: string | null;
  };
  return thumbnail || avatarUrl;
};

const ResultAvatar = ({
  name,
  seed,
  thumbnail,
}: {
  name: string;
  seed: number;
  thumbnail?: string | null;
}) => {
  const tailwind = useTailwind();
  const installationUrl = useAppSelector(state => state.settings.installationUrl);
  const uri = contactPhotoUri(thumbnail, installationUrl);
  return (
    <View style={tailwind.style('rounded-full overflow-hidden')}>
      <OpportunityAvatar name={name} seed={seed} size={AVATAR_SIZE} />
      {uri ? (
        <Image
          testID="search-result-photo"
          source={{ uri }}
          recyclingKey={uri}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
};

const useContactThumbnail = (contact?: Pick<Contact, 'id' | 'thumbnail'> | null) => {
  const stored = useAppSelector(state =>
    contact ? selectContactById(state, contact.id)?.thumbnail : null,
  );
  return contact?.thumbnail || stored;
};

const ResultRow = ({
  testID,
  name,
  seed,
  thumbnail,
  isFirst,
  trailing,
  onPress,
  children,
}: {
  testID: string;
  name: string;
  seed: number;
  thumbnail?: string | null;
  isFirst: boolean;
  trailing?: ReactNode;
  onPress: () => void;
  children: ReactNode;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        tailwind.style('flex-row pl-3.5'),
        { backgroundColor: pressed ? palette.pressed : 'transparent' },
      ]}>
      <View style={tailwind.style('py-3 mr-3')}>
        <ResultAvatar name={name} seed={seed} thumbnail={thumbnail} />
      </View>
      <View
        style={[
          tailwind.style('flex-1 flex-row items-center py-3 pr-3.5'),
          { borderTopWidth: isFirst ? 0 : 1, borderTopColor: palette.hairline },
        ]}>
        <View style={tailwind.style('flex-1')}>{children}</View>
        {trailing}
      </View>
    </Pressable>
  );
};

const RowTitle = ({ text, query, stamp }: { text: string; query: string; stamp?: string }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('flex-row items-center')}>
      <View style={tailwind.style('flex-1 mr-2')}>
        <HighlightedText
          text={text}
          searchQuery={query}
          numberOfLines={1}
          highlightStyle={{ backgroundColor: CRM_TONES.neonTint }}
          style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}
        />
      </View>
      {stamp ? (
        <Text style={[tailwind.style('text-cxs font-inter-normal-20'), { color: palette.muted }]}>
          {stamp}
        </Text>
      ) : null}
    </View>
  );
};

const RowDetail = ({ text, query = '' }: { text: string; query?: string }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <HighlightedText
      text={text}
      searchQuery={query}
      numberOfLines={1}
      highlightStyle={{ backgroundColor: CRM_TONES.neonTint }}
      style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}
    />
  );
};

const InboxLine = ({ inbox, suffix = '' }: { inbox?: SearchInbox; suffix?: string }) => {
  const tailwind = useTailwind();
  const stored = useAppSelector(state => (inbox?.id ? selectInboxById(state, inbox.id) : null));
  const name = inbox?.name ?? stored?.name ?? '';
  const channelType = inbox?.channelType ?? stored?.channelType;
  if (!name) return suffix ? <RowDetail text={suffix} /> : null;
  return (
    <View style={tailwind.style('flex-row items-center')}>
      {channelType ? (
        <FilterChannelIcon channelType={channelType} medium={stored?.medium ?? ''} />
      ) : null}
      <View style={tailwind.style('flex-1 ml-1.5')}>
        <RowDetail text={suffix ? `${name} · ${suffix}` : name} />
      </View>
    </View>
  );
};

export const ConversationResultRow = ({
  item,
  query,
  isFirst,
  onPress,
}: RowProps<Conversation>) => {
  const tailwind = useTailwind();
  const sender = item.meta?.sender;
  const thumbnail = useContactThumbnail(sender);
  const name = sender?.name?.trim() || i18n.t('NEW_CONVERSATION.UNTITLED');
  const agent = item.meta?.assignee?.name?.trim() || i18n.t('SEARCH.UNASSIGNED');
  const matched = matchesQuery(name, query)
    ? undefined
    : [sender?.email, sender?.phoneNumber].find(value => matchesQuery(value, query));
  return (
    <ResultRow
      testID={`search-conversation-${item.id}`}
      name={name}
      seed={sender?.id ?? item.id}
      thumbnail={thumbnail}
      isFirst={isFirst}
      onPress={onPress}>
      <RowTitle text={name} query={query} stamp={searchStamp(item.createdAt, i18n.locale)} />
      <View style={tailwind.style('mt-1 gap-1')}>
        {matched ? <RowDetail text={matched} query={query} /> : null}
        <InboxLine inbox={inboxOf(item)} />
        <RowDetail text={`#${item.id} · ${agent}`} query={query} />
      </View>
    </ResultRow>
  );
};

export const ContactResultRow = ({ item, query, isFirst, onPress }: RowProps<Contact>) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const name = item.name?.trim() || i18n.t('NEW_CONVERSATION.UNTITLED');
  const thumbnail = useContactThumbnail(item);
  const details = [item.phoneNumber, item.email].filter(Boolean).join(' · ');
  return (
    <ResultRow
      testID={`search-contact-${item.id}`}
      name={name}
      seed={item.id}
      thumbnail={thumbnail}
      isFirst={isFirst}
      onPress={onPress}
      trailing={<ChevronRightIcon color={palette.subtle} size={CHEVRON_SIZE} />}>
      <RowTitle text={name} query={query} />
      <View style={tailwind.style('mt-1')}>
        <RowDetail text={details || i18n.t('SEARCH.NO_CONTACT_DETAILS')} query={query} />
      </View>
    </ResultRow>
  );
};

export const MessageResultRow = ({ item, query, isFirst, onPress }: RowProps<Message>) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const name = item.sender?.name?.trim() || i18n.t('SEARCH.EXTERNAL_PLATFORM');
  const content = getPlainText(item.content || item.transcribedText || '');
  return (
    <ResultRow
      testID={`search-message-${item.id}`}
      name={name}
      seed={item.sender?.id ?? item.id}
      thumbnail={senderPhoto(item)}
      isFirst={isFirst}
      onPress={onPress}>
      <RowTitle text={name} query="" stamp={searchStamp(item.createdAt, i18n.locale)} />
      <View style={tailwind.style('mt-1 gap-1')}>
        <HighlightedText
          text={searchSnippet(content, query)}
          searchQuery={query}
          numberOfLines={SNIPPET_LINES}
          highlightStyle={{ backgroundColor: CRM_TONES.neonTint }}
          style={[tailwind.style('text-md font-inter-normal-20'), { color: palette.ink }]}
        />
        <InboxLine
          inbox={inboxOf(item) ?? { id: item.inboxId }}
          suffix={`#${item.conversationId}`}
        />
      </View>
    </ResultRow>
  );
};
