import { CONVERSATION_PRIORITY_ORDER } from '@/constants';
import type { Conversation } from '@/types';

export type SortField = 'activity' | 'created' | 'priority' | 'waiting';
export type SortDirection = 'desc' | 'asc';

const SORT_API: Record<SortField, Record<SortDirection, string>> = {
  activity: { desc: 'last_activity_at_desc', asc: 'last_activity_at_asc' },
  created: { desc: 'created_at_desc', asc: 'created_at_asc' },
  priority: { desc: 'priority_desc', asc: 'priority_asc' },
  waiting: { desc: 'waiting_since_desc', asc: 'waiting_since_asc' },
};

const SORT_SELECTION: Record<string, { field: SortField; direction: SortDirection }> = {
  latest: { field: 'activity', direction: 'desc' },
  last_activity_at_desc: { field: 'activity', direction: 'desc' },
  last_activity_at_asc: { field: 'activity', direction: 'asc' },
  sort_on_created_at: { field: 'created', direction: 'asc' },
  created_at_asc: { field: 'created', direction: 'asc' },
  created_at_desc: { field: 'created', direction: 'desc' },
  sort_on_priority: { field: 'priority', direction: 'desc' },
  priority_desc: { field: 'priority', direction: 'desc' },
  priority_asc: { field: 'priority', direction: 'asc' },
  sort_on_waiting_since: { field: 'waiting', direction: 'asc' },
  waiting_since_asc: { field: 'waiting', direction: 'asc' },
  waiting_since_desc: { field: 'waiting', direction: 'desc' },
};

export function sortSelectionFromApi(sortBy: string): {
  field: SortField;
  direction: SortDirection;
} {
  return SORT_SELECTION[sortBy] ?? { field: 'activity', direction: 'desc' };
}

export function sortApiFromSelection(field: SortField, direction: SortDirection): string {
  if (field === 'activity' && direction === 'desc') {
    return 'latest';
  }
  return SORT_API[field][direction];
}

export function toggleSortDirection(sortBy: string): string {
  const selection = sortSelectionFromApi(sortBy);
  const next: SortDirection = selection.direction === 'desc' ? 'asc' : 'desc';
  return sortApiFromSelection(selection.field, next);
}

export function compareConversations(
  sortBy: string,
  left: Conversation,
  right: Conversation,
): number {
  const { field, direction } = sortSelectionFromApi(sortBy);
  if (field === 'priority') {
    const priorityLeft = CONVERSATION_PRIORITY_ORDER[left.priority || 'low'] ?? 5;
    const priorityRight = CONVERSATION_PRIORITY_ORDER[right.priority || 'low'] ?? 5;
    return direction === 'desc' ? priorityLeft - priorityRight : priorityRight - priorityLeft;
  }
  const sign = direction === 'asc' ? 1 : -1;
  if (field === 'created') {
    return sign * (left.createdAt - right.createdAt);
  }
  if (field === 'waiting') {
    return sign * ((left.waitingSince || 0) - (right.waitingSince || 0));
  }
  return sign * (left.lastActivityAt - right.lastActivityAt);
}
