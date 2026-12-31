import type { MockConversation } from './mockConversations';
import { CHANNELS } from './inboxCatalog';
import type { ChatsListRowData } from '@/screens/chats/chatsRowTypes';

const ASSIGNEE_NAMES: Record<MockConversation['assignee'], string | null> = {
  mine: 'Pedro da Cria Chat',
  unassigned: null,
};

export function mockToChatsRow(mock: MockConversation): ChatsListRowData {
  const channel = CHANNELS.find(item => item.id === mock.channelId);

  return {
    id: mock.id,
    title: mock.title,
    preview: mock.preview,
    timeLabel: mock.timeLabel,
    unreadCount: mock.unreadCount,
    unread: mock.unreadCount > 0,
    resolved: false,
    isNew: false,
    initials: mock.initials,
    avatarColor: mock.avatarColor,
    hasStatusRing: mock.hasStatusRing,
    previewKind: mock.previewKind,
    senderThumbnail: null,
    inbox: channel
      ? {
          name: channel.name,
          channelType: 'Channel::WebWidget',
          medium: '',
        }
      : null,
    assigneeName: ASSIGNEE_NAMES[mock.assignee],
    hmacVerified: false,
    availabilityStatus: mock.unattended ? undefined : 'online',
    lastMessage: null,
    labels: mock.labelId ? [mock.labelId] : [],
    priority: null,
    channelId: mock.channelId,
  };
}
