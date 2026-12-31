import { getInitials } from '@/components-next/common/avatar/Avatar';
import type { Conversation } from '@/types';
import type { Inbox } from '@/types/Inbox';
import { getLastMessage } from '@/utils';
import { isConversationUnread } from '@/utils/conversationUtils';
import { formatRelativeTime, formatTimeToShortForm } from '@/utils/dateTimeUtils';

import { conversationIsNew } from './conversationListFilters';
import type { ChatsListRowData } from './chatsRowTypes';

const ROW_AVATAR_COLORS = ['#E5484D', '#083F3A', '#6D37FF', '#228BE6', '#0E5A52', '#FF7A00'];

function inboxSnapshot(inbox: Inbox | undefined): ChatsListRowData['inbox'] {
  if (!inbox?.name) {
    return null;
  }
  return {
    name: inbox.name,
    channelType: inbox.channelType,
    medium: inbox.medium ?? '',
  };
}

export function conversationToChatsRow(
  conversation: Conversation,
  inbox?: Inbox,
  currentUserId?: number | null,
): ChatsListRowData {
  const sender = conversation.meta?.sender;
  const senderName = sender?.name?.trim() || `Conversa ${conversation.id}`;
  const lastMessage = getLastMessage(conversation);
  const preview =
    lastMessage?.content?.replace(/\s+/g, ' ').trim() ||
    (lastMessage?.attachments?.length ? 'Anexo' : '');

  const isPhoto = Boolean(
    lastMessage?.attachments?.some(attachment => attachment.fileType === 'image'),
  );

  const unread = isConversationUnread(conversation);
  const assigneeName = conversation.meta?.assignee?.name?.trim() || null;

  return {
    id: String(conversation.id),
    conversationId: conversation.id,
    title: senderName,
    preview,
    timeLabel: formatTimeToShortForm(formatRelativeTime(conversation.lastActivityAt)),
    unreadCount: conversation.unreadCount ?? 0,
    unread,
    resolved: conversation.status === 'resolved',
    isNew: conversationIsNew({
      assigneeId: conversation.meta?.assignee?.id,
      currentUserId,
      assignmentUnseen: conversation.additionalAttributes?.assignmentUnseen,
    }),
    initials: getInitials(senderName) ?? '',
    avatarColor:
      ROW_AVATAR_COLORS[conversation.id % ROW_AVATAR_COLORS.length] ?? ROW_AVATAR_COLORS[0]!,
    hasStatusRing: unread,
    previewKind: isPhoto ? 'photo' : 'text',
    senderThumbnail: sender?.thumbnail ?? null,
    inbox: inboxSnapshot(inbox),
    assigneeName,
    hmacVerified: Boolean(conversation.meta?.hmacVerified),
    availabilityStatus: sender?.availabilityStatus,
    lastMessage,
    labels: conversation.labels ?? [],
    pinned: Boolean(conversation.pinned),
    priority: conversation.priority ?? null,
    additionalAttributesType: conversation.additionalAttributes?.type,
  };
}
