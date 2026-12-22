import type { SortField } from '@/store/conversation/conversationSort';

import { type ConversationScope, queryFromScope } from './conversationListFilters';

export const FILTER_STATUS_OPTIONS = [
  { id: 'open', label: 'Abertas' },
  { id: 'all', label: 'Todas' },
  { id: 'resolved', label: 'Resolvidas' },
  { id: 'pending', label: 'Pendentes' },
  { id: 'snoozed', label: 'Adiadas' },
] as const;

export const FILTER_SORT_FIELDS: { id: SortField; label: string }[] = [
  { id: 'activity', label: 'Última atividade' },
  { id: 'created', label: 'Criado em' },
  { id: 'priority', label: 'Prioridade' },
  { id: 'waiting', label: 'Resposta pendente' },
];

const SORT_FILTER_COUNT = 1;

export function activeFilterCount({
  status,
  unattended,
}: {
  status: string;
  unattended: boolean;
}): number {
  return SORT_FILTER_COUNT + Number(status !== 'all') + Number(unattended);
}

export function buildConversationListQuery(input: {
  status: string;
  sortBy: string;
  assigneeType: string;
  scope: ConversationScope;
  page: number;
}) {
  const scopeQuery = queryFromScope(input.scope);
  return {
    status: input.status,
    assigneeType: input.assigneeType,
    page: input.page,
    sortBy: input.sortBy,
    inboxId: scopeQuery.inboxId,
    labels: scopeQuery.labels,
    conversationType: scopeQuery.conversationType,
  };
}
