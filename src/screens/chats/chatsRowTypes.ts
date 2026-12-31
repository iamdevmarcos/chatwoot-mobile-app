import type { AvailabilityStatus, ConversationPriority, Message } from '@/types';
import type { Channel } from '@/types';
import type { PreviewKind } from '@/screens/auth/login-preview/mockConversations';

export type ChatsListRowInbox = {
  name: string;
  channelType: Channel;
  medium: string;
};

export type ChatsListRowData = {
  id: string;
  conversationId?: number;
  title: string;
  preview: string;
  timeLabel: string;
  unreadCount: number;
  unread: boolean;
  resolved: boolean;
  isNew: boolean;
  initials: string;
  avatarColor: string;
  hasStatusRing: boolean;
  previewKind: PreviewKind;
  senderThumbnail: string | null;
  inbox: ChatsListRowInbox | null;
  assigneeName: string | null;
  hmacVerified: boolean;
  availabilityStatus?: AvailabilityStatus;
  lastMessage: Message | null;
  labels: string[];
  pinned?: boolean;
  priority: ConversationPriority | null;
  additionalAttributesType?: string;
  channelId?: string;
};
