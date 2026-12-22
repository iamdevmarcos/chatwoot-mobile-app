import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { getSearchSectionById, SEARCH_SECTIONS } from '@/screens/search/config';
import { searchSection } from '@/store/search/searchActions';
import {
  selectAllSearchSections,
  selectSearchIsCompleted,
  selectSearchIsLoading,
  selectSearchQuery,
} from '@/store/search/searchSelectors';
import { clearSearchResults, prepareNewSearch, setQuery } from '@/store/search/searchSlice';

import {
  CONVERSATION_SEARCH_DEBOUNCE_MS,
  CONVERSATION_SEARCH_MIN_LENGTH,
  shouldFallbackToGlobalSearch,
} from './conversationListSearch';
import type { SearchTab } from './searchResultModel';

export function useConversationListSearch(inboxId: number | null) {
  const dispatch = useAppDispatch();
  const sections = useAppSelector(selectAllSearchSections);
  const isLoading = useAppSelector(selectSearchIsLoading);
  const isCompleted = useAppSelector(selectSearchIsCompleted);
  const query = useAppSelector(selectSearchQuery);
  const [text, setText] = useState('');
  const [globalFallback, setGlobalFallback] = useState(false);
  const [tab, setTab] = useState<SearchTab>('all');
  const requestId = useRef(0);
  const nextPage = useRef<{ abort: () => void } | null>(null);

  const runSearch = useCallback(
    async (query: string, scopedInbox: number | null) => {
      const id = requestId.current + 1;
      requestId.current = id;
      nextPage.current?.abort();
      nextPage.current = null;
      setGlobalFallback(false);
      dispatch(setQuery(query));

      const searchAll = async (scoped: number | undefined) => {
        dispatch(prepareNewSearch());
        const settled = await Promise.allSettled(
          SEARCH_SECTIONS.map(section =>
            dispatch(
              searchSection({
                sectionId: section.id,
                apiEndpoint: section.apiEndpoint,
                transformResponse: section.transformResponse,
                q: query,
                page: 1,
                inboxId: scoped,
              }),
            ).unwrap(),
          ),
        );
        return settled.map(result =>
          result.status === 'fulfilled' ? result.value.items.length : 0,
        );
      };

      const scoped = scopedInbox != null && scopedInbox > 0 ? scopedInbox : undefined;
      const counts = await searchAll(scoped);
      if (requestId.current !== id) {
        return;
      }
      if (shouldFallbackToGlobalSearch(scoped ?? null, counts)) {
        setGlobalFallback(true);
        await searchAll(undefined);
      }
    },
    [dispatch],
  );

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed.length < CONVERSATION_SEARCH_MIN_LENGTH) {
      requestId.current += 1;
      setGlobalFallback(false);
      setTab('all');
      dispatch(clearSearchResults());
      return undefined;
    }
    const timer = setTimeout(() => {
      void runSearch(trimmed, inboxId);
    }, CONVERSATION_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [dispatch, inboxId, runSearch, text]);

  useEffect(
    () => () => {
      dispatch(clearSearchResults());
    },
    [dispatch],
  );

  const loadMore = useCallback(() => {
    if (tab === 'all') return;
    const section = getSearchSectionById(tab);
    const { hasMore, isLoading: isPageLoading, currentPage } = sections[tab];
    if (!section || !hasMore || isPageLoading) return;
    nextPage.current = dispatch(
      searchSection({
        sectionId: section.id,
        apiEndpoint: section.apiEndpoint,
        transformResponse: section.transformResponse,
        q: query,
        page: currentPage,
        inboxId: !globalFallback && inboxId != null && inboxId > 0 ? inboxId : undefined,
      }),
    );
  }, [dispatch, globalFallback, inboxId, query, sections, tab]);

  const retry = useCallback(() => {
    void runSearch(text.trim(), inboxId);
  }, [inboxId, runSearch, text]);

  return {
    text,
    setText,
    tab,
    setTab,
    sections,
    isLoading,
    isCompleted,
    globalFallback,
    loadMore,
    retry,
  };
}
