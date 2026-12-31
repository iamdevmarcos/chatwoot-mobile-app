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

export interface ConversationScope {
  channelId: string | null;
  labelIds: readonly string[];
  unattended: boolean;
}

export const EMPTY_SCOPE: ConversationScope = {
  channelId: null,
  labelIds: [],
  unattended: false,
};

const ALL_INBOXES = '0';

export const inboxFilterFor = (channelId: string | null) => channelId ?? ALL_INBOXES;

export const scopeForInbox = (
  scope: ConversationScope,
  inboxFilter: string,
): ConversationScope => ({
  ...scope,
  channelId: inboxFilter === ALL_INBOXES ? null : inboxFilter,
});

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

export function queryFromScope(scope: ConversationScope): ConversationListQuery {
  const inboxId = Number(scope.channelId);
  const query: ConversationListQuery = {
    inboxId: Number.isInteger(inboxId) && inboxId > 0 ? inboxId : 0,
  };
  if (scope.labelIds.length > 0) {
    query.labels = [...scope.labelIds];
  }
  if (scope.unattended) {
    query.conversationType = 'unattended';
  }
  return query;
}

export function sameScope(left: ConversationScope, right: ConversationScope): boolean {
  return (
    left.channelId === right.channelId &&
    left.unattended === right.unattended &&
    left.labelIds.length === right.labelIds.length &&
    left.labelIds.every(id => right.labelIds.includes(id))
  );
}

export function toggleScopeLabel(scope: ConversationScope, labelId: string): ConversationScope {
  return {
    ...scope,
    labelIds: scope.labelIds.includes(labelId)
      ? scope.labelIds.filter(id => id !== labelId)
      : [...scope.labelIds, labelId],
  };
}

export function scopeSummary(
  scope: ConversationScope,
  channels: readonly FilterChannel[],
): string | null {
  const segments: string[] = [];
  const channel = channels.find(item => item.id === scope.channelId);
  if (channel) {
    segments.push(channel.name);
  }
  const [firstLabel, ...otherLabels] = scope.labelIds;
  if (firstLabel) {
    segments.push(otherLabels.length > 0 ? `${firstLabel} +${otherLabels.length}` : firstLabel);
  }
  return segments.length > 0 ? segments.join(' · ') : null;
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

export function conversationMatchesScope(
  conversation: ListedConversation,
  scope: ConversationScope,
): boolean {
  if (scope.channelId !== null && String(conversation.inboxId) !== scope.channelId) {
    return false;
  }
  const labels = conversation.labels ?? [];
  if (scope.labelIds.length > 0 && !scope.labelIds.some(id => labels.includes(id))) {
    return false;
  }
  if (scope.unattended) {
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
