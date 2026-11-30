import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { SearchBar } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { useChatWindowContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import {
  getMessagesByConversationId,
  selectConversationById,
  selectIsAllMessagesFetched,
  selectIsLoadingMessages,
} from '@/store/conversation/conversationSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Message } from '@/types/Message';
import { useTailwind } from '@/theme/useTailwind';

import { matchConversationMessages } from './moreActionsLogic';

type ConversationSearchSheetProps = {
  conversationId: number;
  visible: boolean;
  onClose: () => void;
};

const preview = (message: Message) => {
  const text = message.content || message.transcribedText || '';
  return text.replace(/\s+/g, ' ').trim();
};

export const ConversationSearchSheet = ({
  conversationId,
  visible,
  onClose,
}: ConversationSearchSheetProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const sheetRef = useRef<SheetRef>(null);
  const { setScrollToMessageId } = useChatWindowContext();
  const [query, setQuery] = useState('');
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const messages = useAppSelector(state => getMessagesByConversationId(state, { conversationId }));
  const isLoading = useAppSelector(selectIsLoadingMessages);
  const allFetched = useAppSelector(selectIsAllMessagesFetched);

  const matches = useMemo(() => matchConversationMessages(messages, query), [messages, query]);

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
      return;
    }
    setQuery('');
    sheetRef.current?.dismiss();
  }, [visible]);

  const loadMore = () => {
    const oldest = [...(conversation?.messages ?? [])].sort(
      (left, right) => left.createdAt - right.createdAt,
    )[0];
    if (!oldest?.id || allFetched || isLoading) return;
    dispatch(
      conversationActions.fetchPreviousMessages({
        conversationId,
        beforeId: oldest.id,
      }),
    );
  };

  const openMatch = (messageId: number) => {
    setScrollToMessageId(messageId);
    onClose();
  };

  return (
    <Sheet ref={sheetRef} detents={[0.72]} onDismiss={onClose}>
      <View style={tailwind.style('px-1 pb-2')}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          autoFocus
          placeholder={i18n.t('CONVERSATION.SEARCH_IN.PLACEHOLDER')}
          onClear={() => setQuery('')}
          isLoading={isLoading}
        />
      </View>
      <View style={tailwind.style('px-4 pb-4')}>
        {query.trim() && matches.length === 0 ? (
          <Animated.Text style={tailwind.style('text-[14px] text-gray-700 py-3')}>
            {i18n.t('CONVERSATION.SEARCH_IN.NO_RESULTS')}
          </Animated.Text>
        ) : null}
        {matches.slice(0, 20).map(message => (
          <Pressable
            key={message.id}
            onPress={() => openMatch(message.id)}
            style={tailwind.style('py-3 border-b border-blackA-A3')}>
            <Animated.Text numberOfLines={2} style={tailwind.style('text-[15px] text-gray-950')}>
              {preview(message) || i18n.t('CONVERSATION.NO_CONTENT')}
            </Animated.Text>
          </Pressable>
        ))}
        {query.trim() && !allFetched ? (
          <Pressable onPress={loadMore} style={tailwind.style('py-3')}>
            <Animated.Text style={tailwind.style('text-[15px] font-inter-medium-24 text-blue-800')}>
              {i18n.t('CONVERSATION.SEARCH_IN.LOAD_MORE')}
            </Animated.Text>
          </Pressable>
        ) : null}
      </View>
    </Sheet>
  );
};
