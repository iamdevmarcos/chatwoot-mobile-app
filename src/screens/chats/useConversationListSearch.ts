import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { SEARCH_SECTIONS } from '@/screens/search/config';
import { searchSection } from '@/store/search/searchActions';
import {
  selectAllSearchSections,
  selectSearchIsCompleted,
  selectSearchIsLoading,
} from '@/store/search/searchSelectors';
import { clearSearchResults, prepareNewSearch, setQuery } from '@/store/search/searchSlice';

import {
  CONVERSATION_SEARCH_DEBOUNCE_MS,
  CONVERSATION_SEARCH_MIN_LENGTH,
  shouldFallbackToGlobalSearch,
} from './conversationListSearch';

export function useConversationListSearch(inboxId: number | null) {
  const dispatch = useAppDispatch();
  const sections = useAppSelector(selectAllSearchSections);
  const isLoading = useAppSelector(selectSearchIsLoading);
  const isCompleted = useAppSelector(selectSearchIsCompleted);
  const [text, setText] = useState('');
  const [globalFallback, setGlobalFallback] = useState(false);
  const requestId = useRef(0);

  const runSearch = useCallback(
    async (query: string, scopedInbox: number | null) => {
      const id = requestId.current + 1;
      requestId.current = id;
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

  return { text, setText, sections, isLoading, isCompleted, globalFallback };
}
