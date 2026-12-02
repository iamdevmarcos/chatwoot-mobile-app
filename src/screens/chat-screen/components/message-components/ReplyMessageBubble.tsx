import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback } from 'react';
import { Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { Image } from 'expo-image';

import { useChatWindowContext } from '@/context';
import { Message } from '@/types';
import { expandTabs } from '@/utils/expandTabs';
import { MESSAGE_VARIANTS } from '@/constants';
import i18n from '@/i18n';

type ReplyMessageBubbleProps = {
  replyMessage: Message;
  variant: string;
};

const tintedVariants = new Set<string>([
  MESSAGE_VARIANTS.AGENT,
  MESSAGE_VARIANTS.BOT,
  MESSAGE_VARIANTS.TEMPLATE,
]);

const attachmentLabel = (fileType: string) => {
  const key = `CONVERSATION.ATTACHMENTS.${fileType}.CONTENT`;
  const translated = i18n.t(key);
  return translated === key ? fileType : translated;
};

const quotePreview = (replyMessage: Message) => {
  const content = replyMessage.content?.trim();
  if (content) {
    const stripped = expandTabs(content)
      .split('\n')[0]
      .replace(/[*_~`]/g, '')
      .trim();
    if (stripped) {
      return stripped;
    }
  }

  const fileType = replyMessage.attachments?.[0]?.fileType;
  return fileType ? attachmentLabel(fileType) : '';
};

const quoteThumb = (replyMessage: Message) => {
  const attachment = replyMessage.attachments?.[0];
  if (!attachment) {
    return null;
  }
  if (attachment.fileType === 'image') {
    return attachment.thumbUrl || attachment.dataUrl || null;
  }
  if (attachment.fileType === 'video') {
    return attachment.thumbUrl || null;
  }
  return null;
};

export const ReplyMessageBubble = (props: ReplyMessageBubbleProps) => {
  const tailwind = useTailwind();
  const replyMessageItem = props.replyMessage as Message;
  const { setScrollToMessageId } = useChatWindowContext();
  const preview = quotePreview(replyMessageItem);
  const thumb = quoteThumb(replyMessageItem);
  const quoteBackground = tintedVariants.has(props.variant) ? 'bg-blackA-A6' : 'bg-blackA-A4';

  const handleScrollToMessage = useCallback(() => {
    if (replyMessageItem?.id) {
      setScrollToMessageId(replyMessageItem.id);
    }
  }, [replyMessageItem?.id, setScrollToMessageId]);

  return (
    <Pressable
      onPress={handleScrollToMessage}
      style={tailwind.style(
        'mb-1 flex-row items-stretch overflow-hidden rounded-[10px]',
        quoteBackground,
      )}>
      <Animated.View style={tailwind.style('w-[3px] bg-green-800')} />
      <Animated.View style={tailwind.style('min-w-0 flex-1 justify-center py-1 pl-2 pr-1.5')}>
        <Animated.Text
          numberOfLines={1}
          style={[
            tailwind.style('text-[13px] leading-[16px] font-inter-medium-24 text-green-800'),
            { letterSpacing: -0.15 },
          ]}>
          {replyMessageItem?.sender?.name}
        </Animated.Text>
        {preview ? (
          <Animated.Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[13px] leading-[17px] font-inter-normal-20 text-gray-800'),
              { letterSpacing: -0.2 },
            ]}>
            {preview}
          </Animated.Text>
        ) : null}
      </Animated.View>
      {thumb ? (
        <Image source={{ uri: thumb }} contentFit="cover" style={{ width: 44, height: 44 }} />
      ) : null}
    </Pressable>
  );
};
