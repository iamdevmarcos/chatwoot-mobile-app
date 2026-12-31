import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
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
import { labelInk } from './labelInk';
import { CheckIcon } from '@/screens/crm/components/crmIcons';
import i18n from '@/i18n';

const AVATAR_SIZE = 52;
const RING_WIDTH = 2;
const BADGE_SIZE = 20;
const UNREAD_DOT_SIZE = 12;
const RESOLVED_ICON_SIZE = 20;
const COLOR_TIME = '#8E8E93';
const COLOR_NEON = '#70F250';
const COLOR_ONLINE = '#2FB344';
const COLOR_VERIFIED = '#228BE6';
const COLOR_NEW = 'rgba(34, 139, 230, 0.14)';
const COLOR_NEW_INK = '#1668B8';
const META_LINE = 16;
const TITLE_LINE = 24;
const ROW_PADDING_VERTICAL = 16;

function rowLabel({ title, unread, resolved }: ChatsListRowData) {
  return [
    title,
    unread ? i18n.t('CONVERSATION.SWIPE.UNREAD') : null,
    resolved ? i18n.t('CONVERSATION.RESOLVED_INDICATOR') : null,
  ]
    .filter(Boolean)
    .join(', ');
}

interface ConversationRowProps {
  conversation: ChatsListRowData;
  allLabels?: Label[];
  onLongPress?: () => void;
}

function LabelChips({ labels, allLabels }: { labels: string[]; allLabels: Label[] }) {
  const visible = labels
    .map(title => allLabels.find(label => label.title === title))
    .filter((label): label is Label => Boolean(label))
    .slice(0, 2);

  if (visible.length === 0) {
    return null;
  }

  return (
    <View style={tailwind.style('flex-row gap-1')}>
      {visible.map(label => (
        <View
          key={label.id}
          style={{
            minHeight: 18,
            maxWidth: 88,
            paddingHorizontal: 6,
            paddingVertical: 2,
            borderRadius: 9,
            backgroundColor: label.color,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[11px] leading-[14px] font-inter-semibold-20'),
              styles.badgeText,
              { color: labelInk(label.color) },
            ]}>
            {label.title}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function ConversationRow({
  conversation,
  allLabels = [],
  onLongPress,
}: ConversationRowProps) {
  const palette = useChatsPalette();
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const hasUnread = conversation.unread;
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
      testID="conversation-row"
      accessibilityRole="button"
      accessibilityLabel={rowLabel(conversation)}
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
              paddingVertical: ROW_PADDING_VERTICAL,
              gap: 4,
            },
          ]}>
          {showMetaRow ? (
            <View style={[tailwind.style('flex-row items-center gap-2'), { minHeight: META_LINE }]}>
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
                      tailwind.style('shrink text-[12px] font-inter-medium-24'),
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

          <View style={[tailwind.style('flex-row items-center'), { minHeight: TITLE_LINE }]}>
            <View style={tailwind.style('flex-1 flex-row items-center min-w-0 mr-2')}>
              {conversation.pinned ? (
                <View style={tailwind.style('mr-1')}>
                  <Icon icon={<PinIcon stroke={palette.muted} />} size={14} />
                </View>
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  tailwind.style('shrink text-[17px] leading-[24px] font-inter-semibold-20'),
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

          <View style={tailwind.style('flex-row items-center')}>
            <View style={tailwind.style('flex-1 mr-2 min-w-0')}>
              <ListMessagePreview
                message={conversation.lastMessage}
                fallback={conversation.preview}
                unread={hasUnread}
              />
            </View>
            {conversation.labels.length > 0 ? (
              <View style={tailwind.style('mr-1')}>
                <LabelChips labels={conversation.labels} allLabels={allLabels} />
              </View>
            ) : null}
            {conversation.isNew ? (
              <View
                style={{
                  minHeight: 16,
                  marginRight: hasUnread ? 4 : 0,
                  paddingHorizontal: 6,
                  borderRadius: 4,
                  backgroundColor: COLOR_NEW,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text
                  style={[
                    tailwind.style('text-[11px] leading-[14px] font-inter-semibold-20'),
                    styles.badgeText,
                    { color: COLOR_NEW_INK },
                  ]}>
                  Nova
                </Text>
              </View>
            ) : null}
            {conversation.resolved ? (
              <View testID="conversation-resolved" style={{ marginRight: hasUnread ? 4 : 0 }}>
                <CheckIcon color={palette.unreadTime} size={RESOLVED_ICON_SIZE} />
              </View>
            ) : null}
            {hasUnread && conversation.unreadCount === 0 ? (
              <View
                testID="conversation-unread-dot"
                style={{
                  width: UNREAD_DOT_SIZE,
                  height: UNREAD_DOT_SIZE,
                  borderRadius: UNREAD_DOT_SIZE / 2,
                  backgroundColor: palette.chip,
                }}
              />
            ) : null}
            {conversation.unreadCount > 0 ? (
              <View
                style={{
                  minWidth: BADGE_SIZE,
                  minHeight: BADGE_SIZE,
                  paddingHorizontal: 6,
                  borderRadius: BADGE_SIZE / 2,
                  backgroundColor: palette.chip,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <Text
                  style={[
                    tailwind.style('text-[12px] leading-[16px] font-inter-semibold-20'),
                    styles.badgeText,
                    { color: palette.onChip },
                  ]}>
                  {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badgeText: { includeFontPadding: false, textAlignVertical: 'center' },
});
