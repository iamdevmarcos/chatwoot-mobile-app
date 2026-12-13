import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Message } from '@/types';
import { Spinner } from '@/components-next';
import { ReplyMessageBubble } from './ReplyMessageBubble';

import { useAppSelector } from '@/hooks';
import { useChatWindowContext } from '@/context';
import { getMessagesByConversationId } from '@/store/conversation/conversationSelectors';
import { MESSAGE_STATUS, MESSAGE_TYPES } from '@/constants';
import { unixTimestampToReadableTime } from '@/utils';
import {
  inlineMessageMetaSpacers,
  isContactOnlyMessage,
  messageMetaLayout,
} from '../message-item/messageBubbleLayout';
import { MarkdownBubble } from './MarkdownBubble';
import { MessageAttachments } from './MessageAttachments';

type ComposedBubbleProps = {
  item: Message;
  variant: string;
  orientation?: string;
  inlineTime?: boolean;
};

export const ComposedBubble = (props: ComposedBubbleProps) => {
  const tailwind = useTailwind();
  const { content, private: isPrivate, contentAttributes, status } = props.item as Message;
  const { conversationId } = useChatWindowContext();

  const messages = useAppSelector(state => getMessagesByConversationId(state, { conversationId }));

  const isReplyMessage = useMemo(
    () => contentAttributes?.inReplyTo !== undefined,
    [contentAttributes?.inReplyTo],
  );

  const replyMessage = useMemo(
    () =>
      contentAttributes && contentAttributes?.inReplyTo
        ? messages.find(message => message.id === contentAttributes?.inReplyTo) || null
        : null,
    [messages, contentAttributes],
  );

  const isMessageSending = status === MESSAGE_STATUS.PROGRESS;
  const contactOnly = isContactOnlyMessage(props.item);
  const metaLayout = messageMetaLayout(props.item);
  const flushMedia = metaLayout === 'overlay';
  const metaSpacers =
    props.inlineTime !== false && metaLayout === 'inline' && content
      ? inlineMessageMetaSpacers(
          content,
          unixTimestampToReadableTime(props.item.createdAt),
          !isPrivate &&
            (props.item.messageType === MESSAGE_TYPES.OUTGOING ||
              props.item.messageType === MESSAGE_TYPES.TEMPLATE),
        )
      : undefined;
  const attachments = props.item.attachments;
  const isWaitingForMedia =
    isMessageSending &&
    !!attachments?.length &&
    attachments.every(attachment => !attachment.dataUrl);
  const showUploadOverlay =
    isMessageSending && !!attachments?.some(attachment => attachment.dataUrl);

  return (
    <Animated.View style={tailwind.style('flex flex-row')}>
      {isPrivate ? (
        <Animated.View style={tailwind.style('w-[3px] bg-amber-700 h-auto rounded-[4px]')} />
      ) : null}
      <Animated.View style={tailwind.style(isPrivate ? 'pl-2.5' : '')}>
        {isReplyMessage && replyMessage ? (
          <ReplyMessageBubble replyMessage={replyMessage} variant={props.variant} />
        ) : null}
        {content && !contactOnly ? (
          <MarkdownBubble
            messageContent={content}
            variant={props.variant}
            metaSpacer={metaSpacers?.metaSpacer}
            metaSpacerSingleLine={metaSpacers?.metaSpacerSingleLine}
          />
        ) : null}
        {isWaitingForMedia && (
          <Animated.View style={tailwind.style('flex h-8 w-16 items-center justify-center')}>
            <Spinner size={12} stroke={tailwind.color('text-gray-900')} />
          </Animated.View>
        )}
        <Animated.View>
          <MessageAttachments
            item={props.item}
            variant={props.variant}
            orientation={props.orientation}
            flushMedia={flushMedia}
          />
          {showUploadOverlay ? (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                tailwind.style('items-center justify-center'),
              ]}>
              <Animated.View
                style={tailwind.style(
                  'h-8 w-8 items-center justify-center rounded-full bg-blackA-A8',
                )}>
                <Spinner size={16} stroke={tailwind.color('text-white')} />
              </Animated.View>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
};
