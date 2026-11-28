import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { AuthStackParamList } from '@/navigation/stack/AuthStack';
import { tailwind } from '@/theme';

import { CameraGlyph } from './glyphs';
import { MockConversation } from './mockConversations';

const AVATAR_SIZE = 52;
const RING_WIDTH = 2;
const BADGE_SIZE = 20;
const COLOR_INK = '#0C0C0C';
const COLOR_PREVIEW = '#667781';
const COLOR_TIME = '#8E8E93';
const COLOR_UNREAD = '#1F7A30';
const COLOR_HAIRLINE = '#E6E6E6';
const COLOR_PRESSED = '#F4F4F4';
const COLOR_CANVAS = '#FFFFFF';
const COLOR_NEON = '#70F250';

interface ConversationRowProps {
  conversation: MockConversation;
}

export function ConversationRow({ conversation }: ConversationRowProps) {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const hasUnread = conversation.unreadCount > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={conversation.title}
      onPress={() =>
        navigation.navigate('ChatPreview', {
          title: conversation.title,
          initials: conversation.initials,
          avatarColor: conversation.avatarColor,
          hasStatusRing: conversation.hasStatusRing,
        })
      }
      style={({ pressed }) => [{ backgroundColor: pressed ? COLOR_PRESSED : COLOR_CANVAS }]}>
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
        </View>
        <View
          style={[
            tailwind.style('flex-1 ml-3 pr-4 justify-center'),
            {
              borderBottomWidth: 0.5,
              borderBottomColor: COLOR_HAIRLINE,
              paddingVertical: 12,
              minHeight: 76,
            },
          ]}>
          <View style={tailwind.style('flex-row items-center')}>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('flex-1 text-[17px] font-inter-semibold-20 mr-3'),
                { color: COLOR_INK },
              ]}>
              {conversation.title}
            </Text>
            <Text
              style={[
                tailwind.style('text-[13px] font-inter-normal-20'),
                { color: hasUnread ? COLOR_UNREAD : COLOR_TIME },
              ]}>
              {conversation.timeLabel}
            </Text>
          </View>
          <View style={tailwind.style('flex-row items-start mt-0.5')}>
            {conversation.previewKind === 'photo' ? (
              <View style={tailwind.style('mr-1 mt-0.5')}>
                <CameraGlyph color={COLOR_PREVIEW} size={15} />
              </View>
            ) : null}
            <Text
              numberOfLines={2}
              ellipsizeMode="tail"
              style={[
                tailwind.style('flex-1 text-[15px] leading-5 font-inter-normal-20 mr-2'),
                { color: COLOR_PREVIEW },
              ]}>
              {conversation.preview}
            </Text>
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
                  marginTop: 2,
                }}>
                <Text style={tailwind.style('text-[12px] font-inter-semibold-20 text-[#0C0C0C]')}>
                  {conversation.unreadCount}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
