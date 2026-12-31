import type { Conversation, Message } from '@/types';
import fromUnixTime from 'date-fns/fromUnixTime';
import { MESSAGE_TYPES } from '@/constants';

import type { FilterState } from '@/store/conversation/conversationFilterSlice';
import { PendingMessage } from '@/store/conversation/conversationTypes';
import { formatDate, type MessageCalendar } from '@/utils/dateTimeUtils';

const filterByStatus = (chatStatus: string, filterStatus: string) =>
  filterStatus === 'all' ? true : chatStatus === filterStatus;

export const shouldApplyFilters = (conversation: Conversation, filters: FilterState) => {
  const { inbox_id: inboxId, status } = filters;
  const { status: chatStatus, inboxId: chatInboxId } = conversation;
  let shouldFilter = filterByStatus(chatStatus, status);
  const hasInboxFilter = inboxId && inboxId !== '0';
  if (hasInboxFilter) {
    const filterByInbox = Number(inboxId) === chatInboxId;
    shouldFilter = shouldFilter && filterByInbox;
  }

  return shouldFilter;
};

export function filterDuplicateSourceMessages(messages: Message[] = []): Message[] {
  const seen = new Set<string>();
  return messages.filter(({ sourceId }) => {
    if (!sourceId) return true;
    if (seen.has(sourceId)) return false;
    seen.add(sourceId);
    return true;
  });
}

export const getLastMessage = (conversation: Conversation): Message | null => {
  // transformConversation normalises this, so the fallback only covers
  // conversations built outside that path.
  const messages = conversation.messages ?? [];
  const fromApi = conversation.lastNonActivityMessage;
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index];
    if (message.messageType !== MESSAGE_TYPES.ACTIVITY) {
      return !fromApi || message.createdAt >= fromApi.createdAt ? message : fromApi;
    }
  }
  return fromApi ?? messages[messages.length - 1] ?? null;
};

export const getReadMessages = (messages: Message[], agentLastSeenAt: number): Message[] => {
  return messages.filter(message => message.createdAt * 1000 <= agentLastSeenAt * 1000);
};

export const getUnreadMessages = (messages: Message[], agentLastSeenAt: number): Message[] => {
  return messages.filter(message => message.createdAt * 1000 > agentLastSeenAt * 1000);
};

export const findPendingMessageIndex = (
  conversation: Conversation,
  message: PendingMessage | Message,
) => {
  const { echoId: tempMessageId } = message;
  return conversation.messages.findIndex(m => m.id === message.id || m.id === tempMessageId);
};

export type SectionGroupMessages = {
  data: Message[];
  date: string;
};

export function getGroupedMessages(
  messages: Message[],
  calendar?: MessageCalendar,
): SectionGroupMessages[] {
  const sections = new Map<string, SectionGroupMessages>();
  for (const message of messages) {
    const day = fromUnixTime(message.createdAt).toDateString();
    let section = sections.get(day);
    if (!section) {
      section = { date: formatDate(message.createdAt, undefined, calendar), data: [] };
      sections.set(day, section);
    }

    const previous = section.data[section.data.length - 1];
    if (previous) {
      const previousSender = previous.sender ? previous.sender.name : '';
      const sender = message.sender ? message.sender.name : '';
      previous.shouldRenderAvatar =
        previousSender !== sender || previous.messageType !== message.messageType;
    }
    section.data.push({ ...message, shouldRenderAvatar: true });
  }
  return Array.from(sections.values());
}

export const extractConversationIdFromUrl = ({ url }: { url: string }) => {
  try {
    const conversationIdMatch = url.match(/\/conversations\/(\d+)/);
    const conversationId = conversationIdMatch ? parseInt(conversationIdMatch[1]) : null;
    return conversationId;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    return null;
  }
};

export const isConversationUnread = ({
  unreadCount,
  agentLastSeenAt,
}: Pick<Conversation, 'unreadCount' | 'agentLastSeenAt'>): boolean =>
  unreadCount > 0 || agentLastSeenAt === 0;
