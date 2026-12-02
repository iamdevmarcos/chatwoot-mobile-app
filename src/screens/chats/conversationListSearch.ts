export const CONVERSATION_SEARCH_MIN_LENGTH = 2;
export const CONVERSATION_SEARCH_DEBOUNCE_MS = 600;

export function shouldFallbackToGlobalSearch(inboxId: number | null, resultCounts: number[]) {
  return inboxId != null && inboxId > 0 && resultCounts.every(count => count === 0);
}
