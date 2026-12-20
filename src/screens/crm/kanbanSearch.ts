export const KANBAN_SEARCH_LIMIT = 100;
export const KANBAN_SEARCH_DEBOUNCE_MS = 400;

export type KanbanSearchPlan = { apply: false } | { apply: true; term: string; delay: number };

export function normalizeKanbanSearch(value: string): string {
  return value.trim().slice(0, KANBAN_SEARCH_LIMIT);
}

export function planKanbanSearch(draft: string, applied: string): KanbanSearchPlan {
  const term = normalizeKanbanSearch(draft);
  if (term === applied) return { apply: false };
  if (!term) return { apply: true, term: '', delay: 0 };
  return { apply: true, term, delay: KANBAN_SEARCH_DEBOUNCE_MS };
}

export function columnsPendingCount(columnIds: number[], listedColumnId: number | null): number[] {
  if (listedColumnId == null || !columnIds.includes(listedColumnId)) return columnIds;
  return columnIds.filter(id => id !== listedColumnId);
}
