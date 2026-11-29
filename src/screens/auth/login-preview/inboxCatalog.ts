export const ASSIGNEE_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'mine', label: 'Minhas' },
  { id: 'unassigned', label: 'Não atribuídas' },
] as const;

export const CHANNELS = [
  { id: 'auth', name: 'Auth cria.chat', mark: 'phone' },
  { id: 'comercial-us', name: 'Comercial US', mark: 'chat' },
  { id: 'comercial', name: 'Comercial', mark: 'chat' },
  { id: 'instagram', name: 'Instagram', mark: 'camera' },
  { id: 'facebook', name: 'Facebook', mark: 'people' },
  { id: 'facebook-organico', name: 'Facebook orgânico', mark: 'people' },
  { id: 'email', name: 'E-mail', mark: 'mail' },
] as const;

export const LABELS = [
  { id: 'acompanhar', name: 'acompanhar', color: '#22C7D6' },
  { id: 'cliente', name: 'cliente', color: '#3DDC4A' },
  { id: 'comunidade-rh', name: 'comunidade-rh', color: '#7B3FF2' },
  { id: 'curioso', name: 'curioso', color: '#E6B325' },
  { id: 'lead', name: 'lead', color: '#8FBF4A' },
] as const;

export type AssigneeFilter = (typeof ASSIGNEE_FILTERS)[number]['id'];
export type Assignee = 'mine' | 'unassigned';
export type ChannelId = (typeof CHANNELS)[number]['id'];
export type ChannelMark = (typeof CHANNELS)[number]['mark'];
export type LabelId = (typeof LABELS)[number]['id'];
export type ConversationViewId = 'all' | 'unattended';

export type InboxView =
  | { kind: 'conversations'; id: ConversationViewId }
  | { kind: 'channel'; id: string }
  | { kind: 'label'; id: string };

export const DEFAULT_INBOX_VIEW: InboxView = { kind: 'conversations', id: 'all' };

export interface InboxConversation {
  assignee: Assignee;
  unattended: boolean;
  channelId: ChannelId;
  labelId: LabelId | null;
}

export function sameInboxView(left: InboxView, right: InboxView) {
  return left.kind === right.kind && left.id === right.id;
}

export function inboxViewTitle(view: InboxView) {
  if (view.kind === 'conversations') {
    return view.id === 'all' ? 'Todas as conversas' : 'Não atendidas';
  }
  if (view.kind === 'channel') {
    return CHANNELS.find(channel => channel.id === view.id)?.name ?? '';
  }
  return LABELS.find(label => label.id === view.id)?.name ?? '';
}

export function inboxViewDot(view: InboxView) {
  if (view.kind !== 'label') return null;
  return LABELS.find(label => label.id === view.id)?.color ?? null;
}

export function conversationMatchesInbox(
  conversation: InboxConversation,
  view: InboxView,
  assignee: AssigneeFilter,
) {
  if (assignee === 'mine' && conversation.assignee !== 'mine') return false;
  if (assignee === 'unassigned' && conversation.assignee !== 'unassigned') return false;
  if (view.kind === 'conversations' && view.id === 'unattended' && !conversation.unattended) {
    return false;
  }
  if (view.kind === 'channel' && conversation.channelId !== view.id) return false;
  if (view.kind === 'label' && conversation.labelId !== view.id) return false;
  return true;
}
