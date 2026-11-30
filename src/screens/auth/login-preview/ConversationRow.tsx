import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackActions } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import type { AuthStackParamList } from '@/navigation/stack/authStackTypes';
import type { ChatsListRowData } from '@/screens/chats/chatsRowTypes';
import { ListMessagePreview } from '@/screens/chats/ListMessagePreview';
import { ChannelIndicator } from '@/components-next/list-components';
import { PriorityIndicator } from '@/components-next/list-components/PriorityIndicator';
import { tailwind } from '@/theme';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import type { Label } from '@/types';
import type { Inbox } from '@/types/Inbox';
import { UserIcon } from '@/svg-icons/list-icons/User';
import { Icon } from '@/components-next/common';
import { PinIcon } from '@/svg-icons';

import { CHANNELS } from './inboxCatalog';

const AVATAR_SIZE = 52;
const RING_WIDTH = 2;
const BADGE_SIZE = 20;
const COLOR_TIME = '#8E8E93';
const COLOR_NEON = '#70F250';
const COLOR_ONLINE = '#2FB344';
const COLOR_VERIFIED = '#228BE6';
const BADGE_INK = '#0C0C0C';
const META_LINE = 16;
const TITLE_LINE = 22;
const PREVIEW_LINE = 20;

interface ConversationRowProps {
  conversation: ChatsListRowData;
  allLabels?: Label[];
  onLongPress?: () => void;
}

function LabelChips({ labels, allLabels }: { labels: string[]; allLabels: Label[] }) {
  const palette = useChatsPalette();
  const visible = labels
    .map(title => allLabels.find(label => label.title === title))
    .filter((label): label is Label => Boolean(label))
    .slice(0, 3);

  if (visible.length === 0) {
    return null;
  }

  return (
    <View style={tailwind.style('flex-row gap-2 mt-0.5 overflow-hidden')}>
      {visible.map(label => (
        <View key={label.id} style={tailwind.style('flex-row items-center')}>
          <View
            style={{
              width: 5,
              height: 5,
              borderRadius: 2.5,
              backgroundColor: label.color,
              marginRight: 4,
            }}
          />
          <Text numberOfLines={1} style={[tailwind.style('text-[12px]'), { color: palette.muted }]}>
            {label.title}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ConversationRow({ conversation, allLabels = [], onLongPress }: ConversationRowProps) {
  const palette = useChatsPalette();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const hasUnread = conversation.unreadCount > 0;
  const channel = CHANNELS.find(item => item.id === conversation.channelId);
  const showMetaRow = Boolean(conversation.inbox?.name || conversation.assigneeName);
  const isOnline = conversation.availabilityStatus === 'online';
  const inboxForChannel = conversation.inbox
    ? ({
        channelType: conversation.inbox.channelType,
        medium: conversation.inbox.medium,
        name: conversation.inbox.name,
      } as Inbox)
    : null;

  const openConversation = () => {
    if (conversation.conversationId) {
      navigation.dispatch(
        StackActions.push('ChatScreen', { conversationId: conversation.conversationId }),
      );
      return;
    }
    if (!conversation.channelId) {
      return;
    }
    navigation.navigate('ChatPreview', {
      title: conversation.title,
      initials: conversation.initials,
      avatarColor: conversation.avatarColor,
      hasStatusRing: conversation.hasStatusRing,
      channelName: channel?.name ?? '',
      channelMark: channel?.mark ?? 'chat',
    });
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={conversation.title}
      onPress={openConversation}
      onLongPress={onLongPress}
      delayLongPress={400}
      style={({ pressed }) => [{ backgroundColor: pressed ? palette.pressed : palette.canvas }]}>
      <View style={tailwind.style('flex-row items-center pl-4')}>
        <View
          style={{
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
            borderRadius: AVATAR_SIZE / 2,
            borderWidth: conversation.hasStatusRing ? RING_WIDTH : 0,
            borderColor: COLOR_NEON,
            padding: conversation.hasStatusRing ? 2 : 0,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {conversation.senderThumbnail ? (
            <Image
              source={{ uri: conversation.senderThumbnail }}
              style={{
                width: conversation.hasStatusRing ? AVATAR_SIZE - 8 : AVATAR_SIZE,
                height: conversation.hasStatusRing ? AVATAR_SIZE - 8 : AVATAR_SIZE,
                borderRadius: AVATAR_SIZE / 2,
              }}
            />
          ) : (
            <View
              style={{
                flex: 1,
                alignSelf: 'stretch',
                borderRadius: AVATAR_SIZE / 2,
                backgroundColor: conversation.avatarColor,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text style={tailwind.style('text-cxs font-inter-semibold-20 text-white')}>
                {conversation.initials}
              </Text>
            </View>
          )}
          {isOnline ? (
            <View
              style={{
                position: 'absolute',
                right: conversation.hasStatusRing ? 4 : 0,
                bottom: conversation.hasStatusRing ? 4 : 0,
                width: 12,
                height: 12,
                borderRadius: 6,
                backgroundColor: COLOR_ONLINE,
                borderWidth: 2,
                borderColor: palette.canvas,
              }}
            />
          ) : null}
        </View>
        <View
          style={[
            tailwind.style('flex-1 ml-3 pr-4'),
            {
              borderBottomWidth: 0.5,
              borderBottomColor: palette.hairline,
              paddingVertical: 11,
            },
          ]}>
          {showMetaRow ? (
            <View
              style={[
                tailwind.style('flex-row items-center mb-0.5 gap-2'),
                { height: META_LINE, minHeight: META_LINE },
              ]}>
              <View style={tailwind.style('flex-1 flex-row items-center min-w-0 gap-1')}>
                {inboxForChannel ? (
                  <ChannelIndicator
                    inbox={inboxForChannel}
                    additionalAttributes={
                      conversation.additionalAttributesType
                        ? { type: conversation.additionalAttributesType }
                        : undefined
                    }
                  />
                ) : null}
                {conversation.inbox?.name ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      tailwind.style('flex-1 text-[12px] font-inter-medium-24'),
                      { color: palette.muted },
                    ]}>
                    {conversation.inbox.name}
                  </Text>
                ) : null}
              </View>
              {conversation.assigneeName ? (
                <View style={tailwind.style('flex-row items-center gap-1 max-w-[45%]')}>
                  <View style={{ width: 14, height: 14 }}>
                    <UserIcon stroke={palette.muted} />
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      tailwind.style('text-[12px] font-inter-medium-24'),
                      { color: palette.muted },
                    ]}>
                    {conversation.assigneeName}
                  </Text>
                </View>
              ) : null}
              {conversation.priority ? (
                <PriorityIndicator priority={conversation.priority} />
              ) : null}
            </View>
          ) : null}

          <View
            style={[
              tailwind.style('flex-row items-center'),
              { height: TITLE_LINE, minHeight: TITLE_LINE },
            ]}>
            <View style={tailwind.style('flex-1 flex-row items-center min-w-0 mr-2')}>
              {conversation.pinned ? (
                <View style={tailwind.style('mr-1')}>
                  <Icon icon={<PinIcon stroke={palette.muted} />} size={14} />
                </View>
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  tailwind.style('shrink text-[17px] font-inter-semibold-20'),
                  { color: palette.ink },
                ]}>
                {conversation.title}
              </Text>
              {conversation.hmacVerified ? (
                <Text style={[tailwind.style('ml-1 text-[13px]'), { color: COLOR_VERIFIED }]}>
                  ✓
                </Text>
              ) : null}
            </View>
            <Text
              style={[
                tailwind.style('text-[13px] font-inter-normal-20'),
                { color: hasUnread ? palette.unreadTime : COLOR_TIME },
              ]}>
              {conversation.timeLabel}
            </Text>
          </View>

          <View
            style={[
              tailwind.style('flex-row items-center'),
              { height: PREVIEW_LINE, minHeight: PREVIEW_LINE },
            ]}>
            <View style={tailwind.style('flex-1 mr-2 min-w-0')}>
              <ListMessagePreview
                message={conversation.lastMessage}
                fallback={conversation.preview}
              />
            </View>
            {hasUnread ? (
              <View
                style={{
                  minWidth: BADGE_SIZE,
                  height: BADGE_SIZE,
                  paddingHorizontal: 6,
                  borderRadius: BADGE_SIZE / 2,
                  backgroundColor: COLOR_NEON,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text
                  style={[
                    tailwind.style('text-[12px] font-inter-semibold-20'),
                    { color: BADGE_INK },
                  ]}>
                  {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>

          {conversation.labels.length > 0 ? (
            <LabelChips labels={conversation.labels} allLabels={allLabels} />
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
