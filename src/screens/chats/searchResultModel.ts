import type { SectionState } from '@/store/search/searchSlice';
import type { SearchSectionType } from '@/store/search/searchTypes';

export type SearchTab = 'all' | SearchSectionType;

export const SEARCH_RESULT_ORDER: SearchSectionType[] = ['conversations', 'contacts', 'messages'];
export const SEARCH_TABS: SearchTab[] = ['all', ...SEARCH_RESULT_ORDER];
export const SEARCH_PREVIEW_LIMIT = 3;

const SNIPPET_MAX_LEAD = 45;
const SNIPPET_CONTEXT = 30;
const MILLISECONDS = 1000;

export function searchCountLabel({
  items,
  hasMore,
  isLoading,
  hasError,
}: Pick<SectionState, 'items' | 'hasMore' | 'isLoading' | 'hasError'>): string | undefined {
  if ((isLoading || hasError) && items.length === 0) return undefined;
  return hasMore ? `${items.length}+` : `${items.length}`;
}

export function matchesQuery(value: string | null | undefined, query: string): boolean {
  return Boolean(value?.toLowerCase().includes(query.trim().toLowerCase()));
}

export function searchSnippet(content: string, query: string): string {
  const text = content.replace(/\s+/g, ' ').trim();
  const match = text.toLowerCase().indexOf(query.trim().toLowerCase());
  if (match <= SNIPPET_MAX_LEAD) return text;
  const wordStart = text.indexOf(' ', match - SNIPPET_CONTEXT) + 1;
  return `…${text.slice(Math.min(wordStart, match))}`;
}

export function searchStamp(timestamp: number, locale: string, now = new Date()): string {
  if (!timestamp) return '';
  const date = new Date(timestamp * MILLISECONDS);
  const day = `${date.getDate()}`.padStart(2, '0');
  if (date.toDateString() === now.toDateString()) {
    const hours = `${date.getHours()}`.padStart(2, '0');
    const minutes = `${date.getMinutes()}`.padStart(2, '0');
    return `${hours}:${minutes}`;
  }
  const month = new Intl.DateTimeFormat(locale.replace('_', '-'), { month: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim();
  return date.getFullYear() === now.getFullYear()
    ? `${day} ${month}`
    : `${day} ${month} ${date.getFullYear()}`;
}
