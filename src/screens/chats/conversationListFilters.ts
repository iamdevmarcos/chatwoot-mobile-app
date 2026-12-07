import type { Channel, Conversation, Label } from '@/types';
import { InboxTypes } from '@/types';
import type { Inbox } from '@/types/Inbox';
import type { ChannelMark, InboxView } from '@/screens/auth/login-preview/inboxCatalog';
import { isAWhatsAppCloudChannel } from '@/utils/inboxUtils';

export interface FilterChannel {
  id: string;
  name: string;
  mark: ChannelMark;
  channelType: Channel;
  medium: string;
  officialWhatsAppApi: boolean;
}

export interface FilterLabel {
  id: string;
  name: string;
  color: string;
}

export interface ConversationListQuery {
  inboxId: number;
  labels?: string[];
  conversationType?: 'unattended';
}

type ListedConversation = {
  inboxId: Conversation['inboxId'];
  labels?: Conversation['labels'] | null;
  firstReplyCreatedAt?: Conversation['firstReplyCreatedAt'] | null;
  waitingSince?: Conversation['waitingSince'] | null;
};

export function channelMarkFor(channelType: Inbox['channelType'], medium: string): ChannelMark {
  if (channelType === InboxTypes.WHATSAPP) return 'phone';
  if (channelType === InboxTypes.TWILIO && medium === 'whatsapp') return 'phone';
  if (channelType === InboxTypes.INSTAGRAM) return 'camera';
  if (channelType === InboxTypes.FB) return 'people';
  if (channelType === InboxTypes.EMAIL) return 'mail';
  return 'chat';
}

export function compareFilterNames(left: string, right: string): number {
  return left.localeCompare(right, 'pt-BR', { sensitivity: 'base', numeric: true });
}

export function channelsFromInboxes(inboxes: Inbox[]): FilterChannel[] {
  return inboxes
    .map(inbox => ({
      id: String(inbox.id),
      name: inbox.name,
      mark: channelMarkFor(inbox.channelType, inbox.medium),
      channelType: inbox.channelType,
      medium: inbox.medium,
      officialWhatsAppApi: isAWhatsAppCloudChannel(inbox),
    }))
    .sort((left, right) => compareFilterNames(left.name, right.name));
}

export function labelsOnSidebar(labels: Label[]): FilterLabel[] {
  return labels
    .filter(label => label.showOnSidebar)
    .map(label => ({
      id: label.title,
      name: label.title,
      color: label.color,
    }))
    .sort((left, right) => compareFilterNames(left.name, right.name));
}

export function queryFromInboxView(view: InboxView): ConversationListQuery {
  if (view.kind === 'channel') {
    const inboxId = Number(view.id);
    return { inboxId: Number.isInteger(inboxId) && inboxId > 0 ? inboxId : 0 };
  }
  if (view.kind === 'label') {
    return view.id ? { inboxId: 0, labels: [view.id] } : { inboxId: 0 };
  }
  if (view.id === 'unattended') {
    return { inboxId: 0, conversationType: 'unattended' };
  }
  return { inboxId: 0 };
}

export function conversationIsNew(input: {
  assigneeId: number | null | undefined;
  currentUserId: number | null | undefined;
  assignmentUnseen: boolean | null | undefined;
}): boolean {
  if (input.assignmentUnseen !== true) return false;
  if (input.currentUserId == null || input.assigneeId == null) return false;
  return Number(input.assigneeId) === Number(input.currentUserId);
}

export function conversationMatchesView(
  conversation: ListedConversation,
  view: InboxView,
): boolean {
  if (view.kind === 'channel') {
    return String(conversation.inboxId) === view.id;
  }
  if (view.kind === 'label') {
    return (conversation.labels ?? []).includes(view.id);
  }
  if (view.id === 'unattended') {
    return conversation.firstReplyCreatedAt == null || conversation.waitingSince != null;
  }
  return true;
}

export function inboxViewCaption(
  view: InboxView,
  channels: readonly FilterChannel[],
  labels: readonly FilterLabel[],
): { title: string; dot: string | null } | null {
  if (view.kind === 'conversations' && view.id === 'all') return null;
  if (view.kind === 'conversations') return { title: 'Não atendidas', dot: null };
  if (view.kind === 'channel') {
    return { title: channels.find(channel => channel.id === view.id)?.name ?? '', dot: null };
  }
  const label = labels.find(item => item.id === view.id);
  return { title: label?.name ?? '', dot: label?.color ?? null };
}

export function buildChatsFilterCaption(input: {
  view: InboxView;
  channels: readonly FilterChannel[];
  labels: readonly FilterLabel[];
  status: string;
  sortBy: string;
  defaultStatus?: string;
  defaultSort?: string;
  statusLabel: (id: string) => string;
  sortLabel: (id: string) => string;
}): { title: string; dot: string | null } | null {
  const {
    view,
    channels,
    labels,
    status,
    sortBy,
    defaultStatus = 'open',
    defaultSort = 'latest',
    statusLabel,
    sortLabel,
  } = input;

  const segments: string[] = [];
  const viewCaption = inboxViewCaption(view, channels, labels);
  if (viewCaption?.title) {
    segments.push(viewCaption.title);
  }
  if (status !== defaultStatus) {
    segments.push(statusLabel(status));
  }
  if (sortBy !== defaultSort) {
    segments.push(sortLabel(sortBy));
  }
  if (segments.length === 0) {
    return null;
  }
  return { title: segments.join(' · '), dot: viewCaption?.dot ?? null };
}
