import type { InboxView } from '@/screens/auth/login-preview/inboxCatalog';
import {
  sortSelectionFromApi,
  type SortDirection,
  type SortField,
} from '@/store/conversation/conversationSort';
import type { Channel } from '@/types';

import { queryFromInboxView } from './conversationListFilters';

type NamedOption = { id: string; name: string; color?: string };
type ChannelOption = NamedOption & { channelType?: Channel; medium?: string };

export const FILTER_STATUS_OPTIONS = [
  { id: 'open', label: 'Abertas' },
  { id: 'resolved', label: 'Resolvidas' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'snoozed', label: 'Adiadas' },
  { id: 'all', label: 'Todas' },
] as const;

export const FILTER_SORT_FIELDS: { id: SortField; label: string }[] = [
  { id: 'activity', label: 'Última atividade' },
  { id: 'created', label: 'Criado em' },
  { id: 'priority', label: 'Prioridade' },
  { id: 'waiting', label: 'Resposta pendente' },
];

export type ActiveFilterChip = {
  id: 'status' | 'sort' | 'channel' | 'label' | 'unattended';
  label: string;
  direction?: SortDirection;
  dot?: string;
  channelType?: Channel;
  medium?: string;
};

export function statusFilterLabel(status: string): string {
  return FILTER_STATUS_OPTIONS.find(option => option.id === status)?.label ?? 'Abertas';
}

export function sortFilterLabel(sortBy: string): string {
  const selection = sortSelectionFromApi(sortBy);
  return (
    FILTER_SORT_FIELDS.find(option => option.id === selection.field)?.label ?? 'Última atividade'
  );
}

export function presentedFilterChips(chips: readonly ActiveFilterChip[], revealed: boolean) {
  return revealed ? [...chips] : [];
}

export function activeFilterChips(input: {
  status: string;
  sortBy: string;
  view: InboxView;
  channels: readonly ChannelOption[];
  labels: readonly NamedOption[];
}): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  if (input.status !== 'all') {
    chips.push({ id: 'status', label: statusFilterLabel(input.status) });
  }
  const sort = sortSelectionFromApi(input.sortBy);
  chips.push({
    id: 'sort',
    label: sortFilterLabel(input.sortBy),
    direction: sort.direction,
  });
  if (input.view.kind === 'channel') {
    const channel = input.channels.find(item => item.id === input.view.id);
    chips.push({
      id: 'channel',
      label: channel?.name ?? 'Canal',
      channelType: channel?.channelType,
      medium: channel?.medium,
    });
  }
  if (input.view.kind === 'label') {
    const label = input.labels.find(item => item.id === input.view.id);
    chips.push({
      id: 'label',
      label: label?.name ?? input.view.id,
      dot: label?.color,
    });
  }
  if (input.view.kind === 'conversations' && input.view.id === 'unattended') {
    chips.push({ id: 'unattended', label: 'Não atendidas' });
  }
  return chips;
}

export function buildConversationListQuery(input: {
  status: string;
  sortBy: string;
  assigneeType: string;
  view: InboxView;
  page: number;
}) {
  const viewQuery = queryFromInboxView(input.view);
  return {
    status: input.status,
    assigneeType: input.assigneeType,
    page: input.page,
    sortBy: input.sortBy,
    inboxId: viewQuery.inboxId,
    labels: viewQuery.labels,
    conversationType: viewQuery.conversationType,
  };
}

export function channelSummary(view: InboxView, channels: readonly NamedOption[]): string {
  if (view.kind !== 'channel') {
    return 'Todos';
  }
  return channels.find(channel => channel.id === view.id)?.name ?? 'Todos';
}

export function refineSummary(view: InboxView, labels: readonly NamedOption[]): string {
  if (view.kind === 'label') {
    return labels.find(label => label.id === view.id)?.name ?? 'Etiqueta';
  }
  if (view.kind === 'conversations' && view.id === 'unattended') {
    return 'Não atendidas';
  }
  return 'Etiqueta';
}
