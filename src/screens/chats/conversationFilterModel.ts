import {
  type SortDirection,
  type SortField,
  sortSelectionFromApi,
} from '@/store/conversation/conversationSort';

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

export const FILTER_SORT_DIRECTIONS: { id: SortDirection; label: string; arrow: string }[] = [
  { id: 'desc', label: 'Recentes primeiro', arrow: '↓' },
  { id: 'asc', label: 'Antigas primeiro', arrow: '↑' },
];

const SORT_FILTER_COUNT = 1;
const UNATTENDED_LABEL = 'Não atendidas';

export function activeFilterCount({
  status,
  unattended,
}: {
  status: string;
  unattended: boolean;
}): number {
  return SORT_FILTER_COUNT + Number(status !== 'all') + Number(unattended);
}

export function filterSummary({
  status,
  sortBy,
  unattended,
}: {
  status: string;
  sortBy: string;
  unattended: boolean;
}): { text: string; spoken: string } {
  const sort = sortSelectionFromApi(sortBy);
  const direction = FILTER_SORT_DIRECTIONS.find(option => option.id === sort.direction);
  const segments = [
    FILTER_STATUS_OPTIONS.find(option => option.id === status)?.label,
    unattended ? UNATTENDED_LABEL : null,
    FILTER_SORT_FIELDS.find(option => option.id === sort.field)?.label,
  ].filter(Boolean);
  return {
    text: `${segments.join(' · ')} ${direction?.arrow}`,
    spoken: [...segments, direction?.label].join(', '),
  };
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
