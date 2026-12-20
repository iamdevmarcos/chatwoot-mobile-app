import { Image } from 'expo-image';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MESSAGE_VARIANTS } from '@/constants';
import i18n from '@/i18n';
import { ChatWallpaper } from '@/screens/auth/login-preview/ChatWallpaper';
import { AudioBubble } from '@/screens/chat-screen/components/message-components/AudioBubble';
import { formatStamp } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';

import { CloseIcon } from './crmIcons';
import { fetchConversationPreview } from '../crmService';
import type { PeekMessage } from '../kanbanColumn';

const PEEK_IMAGE_WIDTH = 220;
const PEEK_IMAGE_HEIGHT = 180;
const PEEK_IMAGE_RADIUS = 10;
const PEEK_IMAGE_GAP = 6;
const PEEK_AUDIO_WIDTH = 220;

const attachmentLabel = (type: string) => {
  if (type === 'image') return i18n.t('CRM.PEEK_IMAGE');
  if (type === 'audio') return i18n.t('CRM.PEEK_AUDIO');
  if (type === 'video') return i18n.t('CRM.PEEK_VIDEO');
  return i18n.t('CRM.PEEK_ATTACHMENT');
};

const MessageRow = ({ message }: { message: PeekMessage }) => {
  const palette = useChatsPalette();
  const isDark = useTailwind().isDark;
  const hasMedia = message.images.length > 0 || message.audios.length > 0;
  const body =
    message.text || (hasMedia ? '' : message.attachment ? attachmentLabel(message.attachment) : '');
  if (message.kind === 'activity') {
    return (
      <Text
        style={{
          alignSelf: 'center',
          marginVertical: 6,
          color: palette.subtle,
          fontSize: 12,
          fontFamily: 'Inter-400-20',
          textAlign: 'center',
        }}>
        {body}
      </Text>
    );
  }
  const outgoing = message.kind === 'outgoing' && !message.private;
  const background = message.private
    ? isDark
      ? '#332B1C'
      : '#FEF3C7'
    : outgoing
      ? isDark
        ? '#0E401C'
        : '#D9FDD3'
      : isDark
        ? '#083F3A'
        : '#FFFFFF';
  const ink = isDark ? '#F2F2F2' : '#0C0C0C';
  return (
    <View
      style={{
        alignSelf: outgoing ? 'flex-end' : 'flex-start',
        maxWidth: '82%',
        minWidth: message.audios.length ? PEEK_AUDIO_WIDTH : undefined,
        marginVertical: 3,
        paddingHorizontal: message.images.length ? 4 : 12,
        paddingVertical: message.images.length ? 4 : 8,
        borderRadius: 12,
        backgroundColor: background,
      }}>
      {message.private ? (
        <Text
          style={{
            color: palette.subtle,
            fontSize: 11,
            marginBottom: 2,
            marginHorizontal: message.images.length ? 8 : 0,
            fontFamily: 'Inter-500-24',
          }}>
          {i18n.t('CRM.PEEK_PRIVATE')}
        </Text>
      ) : null}
      {message.audios.map(audio => (
        <View key={`${message.id}-${audio.url}`} testID="crm-peek-audio">
          <AudioBubble
            audioSrc={audio.url}
            extension={audio.extension}
            variant={
              message.private
                ? MESSAGE_VARIANTS.PRIVATE
                : outgoing
                  ? MESSAGE_VARIANTS.AGENT
                  : MESSAGE_VARIANTS.USER
            }
          />
        </View>
      ))}
      {message.images.map((uri, index) => (
        <Image
          key={`${message.id}-${uri}`}
          testID="crm-peek-image"
          accessibilityLabel={i18n.t('CRM.PEEK_IMAGE')}
          source={{ uri }}
          contentFit="cover"
          style={{
            width: PEEK_IMAGE_WIDTH,
            height: PEEK_IMAGE_HEIGHT,
            borderRadius: PEEK_IMAGE_RADIUS,
            marginBottom: index === message.images.length - 1 && !body ? 0 : PEEK_IMAGE_GAP,
            backgroundColor: palette.field,
          }}
        />
      ))}
      {body ? (
        <Text
          style={{
            color: ink,
            fontSize: 15,
            lineHeight: 20,
            fontFamily: 'Inter-400-20',
            paddingHorizontal: message.images.length ? 8 : 0,
          }}>
          {body}
        </Text>
      ) : null}
      <Text
        style={{
          marginTop: 4,
          marginHorizontal: message.images.length ? 8 : 0,
          color: palette.subtle,
          fontSize: 11,
          fontFamily: 'Inter-400-20',
        }}>
        {formatStamp(message.createdAt)}
      </Text>
    </View>
  );
};

export const ConversationPeek = ({
  conversationId,
  name,
  visible,
  onClose,
  onOpen,
}: {
  conversationId: number | null;
  name: string;
  visible: boolean;
  onClose: () => void;
  onOpen: () => void;
}) => {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<PeekMessage>>(null);
  const stick = useRef(true);
  const prepend = useRef(false);
  const height = useRef(0);
  const olderLock = useRef(false);
  const request = useRef(0);
  const [messages, setMessages] = useState<PeekMessage[]>([]);
  const [title, setTitle] = useState(name);
  const [loading, setLoading] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (before?: number) => {
      if (!conversationId) return;
      const token = ++request.current;
      if (before) setLoadingOlder(true);
      else setLoading(true);
      try {
        const preview = await fetchConversationPreview(conversationId, before);
        if (token !== request.current) return;
        setTitle(preview.contactName || name);
        setHasMore(preview.hasMore);
        setError('');
        setMessages(current => {
          if (!before) return preview.messages;
          const seen = new Set(current.map(item => item.id));
          return [...preview.messages.filter(item => !seen.has(item.id)), ...current];
        });
      } catch (loadError) {
        if (token !== request.current) return;
        if (!before) {
          setMessages([]);
          setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.PEEK_ERROR'));
        }
      } finally {
        if (token === request.current) {
          olderLock.current = false;
          setLoading(false);
          setLoadingOlder(false);
        }
      }
    },
    [conversationId, name],
  );

  useEffect(() => {
    if (!visible || !conversationId) return;
    stick.current = true;
    prepend.current = false;
    olderLock.current = false;
    setTitle(name);
    setMessages([]);
    setError('');
    void load();
    return () => {
      request.current += 1;
    };
  }, [visible, conversationId, load, name]);

  const loadOlder = () => {
    const first = messages[0];
    if (!first || loading || loadingOlder || olderLock.current || !hasMore) return;
    olderLock.current = true;
    stick.current = false;
    prepend.current = true;
    void load(first.id);
  };

  const onScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    stick.current = false;
    if (contentSize.height > layoutMeasurement.height + 24 && contentOffset.y < 48) loadOlder();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {visible ? (
        <View style={{ flex: 1, backgroundColor: palette.canvas, paddingTop: insets.top }}>
          <View
            style={{
              minHeight: 56,
              paddingLeft: 16,
              paddingRight: 8,
              flexDirection: 'row',
              alignItems: 'center',
              borderBottomWidth: 1,
              borderBottomColor: palette.hairline,
              backgroundColor: palette.canvas,
            }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ color: palette.subtle, fontSize: 12, fontFamily: 'Inter-400-20' }}>
                {i18n.t('CRM.PEEK')}
              </Text>
              <Text
                numberOfLines={1}
                style={{ color: palette.ink, fontSize: 16, fontFamily: 'Inter-600-20' }}>
                {title || name}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.CONVERSATION')}
              onPress={onOpen}
              hitSlop={6}
              style={{ height: 32, paddingHorizontal: 8, justifyContent: 'center' }}>
              <Text style={{ color: palette.ink, fontSize: 14, fontFamily: 'Inter-600-20' }}>
                {i18n.t('CRM.OPEN_CHAT')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CRM.CANCEL')}
              onPress={onClose}
              hitSlop={6}
              style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
              <CloseIcon color={palette.ink} size={18} />
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <ChatWallpaper />

            {loading ? (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator color={palette.ink} />
                <Text style={{ marginTop: 8, color: palette.muted, fontFamily: 'Inter-400-20' }}>
                  {i18n.t('CRM.PEEK_LOADING')}
                </Text>
              </View>
            ) : error ? (
              <View
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
                <Text
                  style={{ color: palette.muted, textAlign: 'center', fontFamily: 'Inter-400-20' }}>
                  {error}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void load()}
                  style={{ marginTop: 12 }}>
                  <Text style={{ color: palette.ink, fontFamily: 'Inter-600-20' }}>
                    {i18n.t('CRM.RETRY')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <FlatList
                ref={list}
                data={messages}
                keyExtractor={item => String(item.id)}
                contentContainerStyle={{
                  flexGrow: 1,
                  paddingHorizontal: 16,
                  paddingTop: 12,
                  paddingBottom: insets.bottom + 16,
                }}
                ListHeaderComponent={
                  hasMore ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={loadOlder}
                      style={{ alignSelf: 'center', marginBottom: 8 }}>
                      <Text
                        style={{ color: palette.muted, fontSize: 12, fontFamily: 'Inter-500-24' }}>
                        {i18n.t('CRM.LOAD_MORE')}
                      </Text>
                    </Pressable>
                  ) : (
                    <Text
                      style={{
                        alignSelf: 'center',
                        marginBottom: 8,
                        color: palette.subtle,
                        fontSize: 12,
                        fontFamily: 'Inter-400-20',
                      }}>
                      {messages.length ? i18n.t('CRM.PEEK_START') : i18n.t('CRM.PEEK_EMPTY')}
                    </Text>
                  )
                }
                renderItem={({ item }) => <MessageRow message={item} />}
                onScroll={onScroll}
                scrollEventThrottle={80}
                onContentSizeChange={(_, nextHeight) => {
                  if (prepend.current) {
                    list.current?.scrollToOffset({
                      offset: Math.max(0, nextHeight - height.current),
                      animated: false,
                    });
                    prepend.current = false;
                  } else if (stick.current) {
                    list.current?.scrollToEnd({ animated: false });
                  }
                  height.current = nextHeight;
                }}
                style={{ flex: 1, backgroundColor: 'transparent' }}
              />
            )}
          </View>
        </View>
      ) : null}
    </Modal>
  );
};
