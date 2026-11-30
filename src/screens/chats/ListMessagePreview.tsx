import React from 'react';
import { Text, View } from 'react-native';

import { Icon } from '@/components-next';
import { MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import { getPlainText } from '@/utils/messageFormatterUtils';
import { OutgoingIcon, PrivateNoteIcon } from '@/svg-icons';
import { AudioIcon, DocumentAttachmentIcon, ImageAttachmentIcon } from '@/svg-icons';
import i18n from '@/i18n';

import { tailwind } from '@/theme';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

type ListMessagePreviewProps = {
  message: Message | null;
  fallback: string;
};

function attachmentIcon(fileType?: string) {
  if (fileType === 'image') return <ImageAttachmentIcon />;
  if (fileType === 'audio') return <AudioIcon />;
  return <DocumentAttachmentIcon />;
}

export function ListMessagePreview({ message, fallback }: ListMessagePreviewProps) {
  const palette = useChatsPalette();

  if (!message) {
    return (
      <Text
        numberOfLines={1}
        style={[tailwind.style('flex-1 text-[15px]'), { color: palette.preview }]}>
        {fallback || i18n.t('CONVERSATION.NO_CONTENT')}
      </Text>
    );
  }

  const isPrivate = Boolean(message.private);
  const isOutgoing = message.messageType === MESSAGE_TYPES.OUTGOING;
  const lead = isPrivate ? (
    <Icon icon={<PrivateNoteIcon />} />
  ) : isOutgoing ? (
    <Icon icon={<OutgoingIcon />} />
  ) : null;

  const plain = getPlainText(message.contentAttributes?.email?.subject || message.content || '');

  if (plain) {
    return (
      <View style={tailwind.style('flex-1 flex-row items-center gap-1')}>
        {lead}
        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[tailwind.style('flex-1 text-[15px] leading-[20px]'), { color: palette.preview }]}>
          {plain}
        </Text>
      </View>
    );
  }

  const fileType = message.attachments?.[0]?.fileType;
  if (message.attachments?.length) {
    return (
      <View style={tailwind.style('flex-1 flex-row items-center gap-1')}>
        {lead}
        <Icon icon={attachmentIcon(fileType)} />
        <Text
          numberOfLines={1}
          style={[tailwind.style('flex-1 text-[15px]'), { color: palette.preview }]}>
          {i18n.t(`CONVERSATION.ATTACHMENTS.${fileType || 'file'}.CONTENT`)}
        </Text>
      </View>
    );
  }

  return (
    <View style={tailwind.style('flex-1 flex-row items-center gap-1')}>
      {lead}
      <Text
        numberOfLines={1}
        style={[tailwind.style('flex-1 text-[15px]'), { color: palette.preview }]}>
        {fallback}
      </Text>
    </View>
  );
}
