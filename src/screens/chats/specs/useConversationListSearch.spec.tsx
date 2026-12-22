import React from 'react';
import { configureStore, type Store } from '@reduxjs/toolkit';
import TestRenderer, { act } from 'react-test-renderer';

import searchReducer from '@/store/search/searchSlice';
import { SearchService } from '@/store/search/searchService';

import { CONVERSATION_SEARCH_DEBOUNCE_MS } from '../conversationListSearch';
import { useConversationListSearch } from '../useConversationListSearch';

let mockStore: Store;

jest.mock('@/hooks', () => ({
  useAppDispatch: () => mockStore.dispatch,
  useAppSelector: (selector: (state: unknown) => unknown) => {
    const { useSyncExternalStore } = jest.requireActual<typeof React>('react');
    return useSyncExternalStore(mockStore.subscribe, () => selector(mockStore.getState()));
  },
}));
jest.mock('@/store/search/searchService', () => ({ SearchService: { searchSection: jest.fn() } }));
jest.mock('@/screens/search/config', () => {
  const sections = ['contacts', 'conversations', 'messages'].map(id => ({
    id,
    apiEndpoint: `search/${id}`,
    transformResponse: () => [],
  }));
  return {
    SEARCH_SECTIONS: sections,
    getSearchSectionById: (id: string) => sections.find(section => section.id === id),
  };
});

const PAGE_SIZE = 15;
const INBOX_ID = 7;
const search = jest.mocked(SearchService.searchSection);
const page = (start: number, size: number) => ({
  items: Array.from({ length: size }, (_, index) => ({ id: start + index })) as never[],
});

const mount = () => {
  mockStore = configureStore({ reducer: { search: searchReducer } });
  const result = {} as { current: ReturnType<typeof useConversationListSearch> };
  const Probe = () => {
    result.current = useConversationListSearch(INBOX_ID);
    return null;
  };
  act(() => {
    TestRenderer.create(<Probe />);
  });
  return result;
};

const type = async (result: ReturnType<typeof mount>, text: string) => {
  act(() => result.current.setText(text));
  await act(async () => {
    await jest.advanceTimersByTimeAsync(CONVERSATION_SEARCH_DEBOUNCE_MS);
  });
};

describe('useConversationListSearch', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    search.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  it('appends the next page of the open tab in the same inbox', async () => {
    search.mockResolvedValue(page(1, PAGE_SIZE));
    const result = mount();
    await type(result, 'helena');
    act(() => result.current.setTab('conversations'));
    search.mockResolvedValue(page(100, 2));
    await act(async () => result.current.loadMore());

    expect(search).toHaveBeenLastCalledWith(
      'search/conversations',
      expect.any(Function),
      { q: 'helena', page: 2, inboxId: INBOX_ID },
      expect.anything(),
    );
    expect(result.current.sections.conversations.items).toHaveLength(PAGE_SIZE + 2);
    expect(result.current.sections.conversations.hasMore).toBe(false);
  });

  it('keeps the loaded results when the next page fails', async () => {
    search.mockResolvedValue(page(1, PAGE_SIZE));
    const result = mount();
    await type(result, 'helena');
    act(() => result.current.setTab('messages'));
    search.mockRejectedValue(new Error('offline'));
    await act(async () => result.current.loadMore());

    expect(result.current.sections.messages.items).toHaveLength(PAGE_SIZE);
    expect(result.current.sections.messages.hasError).toBe(true);
  });

  it('goes back to every result when the search is cleared', async () => {
    search.mockResolvedValue(page(1, 1));
    const result = mount();
    await type(result, 'helena');
    act(() => result.current.setTab('contacts'));
    act(() => result.current.setText(''));

    expect(result.current.tab).toBe('all');
    expect(result.current.sections.contacts.items).toHaveLength(0);
  });
});
