import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { fetchMyDay } from '../myDayService';
import { useMyDay } from '../useMyDay';
import { opportunity } from './fixtures';

const mockSession = { accountId: 1, userId: 2 };

jest.mock('@/hooks', () => ({
  useAppSelector: (selector: (state: unknown) => unknown) => selector(mockSession),
}));
jest.mock('@/store/auth/authSelectors', () => ({
  selectCurrentUserAccountId: (state: typeof mockSession) => state.accountId,
  selectUserId: (state: typeof mockSession) => state.userId,
}));
jest.mock('@react-navigation/native', () => ({ useIsFocused: () => true }));
jest.mock('../myDayMock', () => ({ MY_DAY_MOCK_COUNT: 0 }));
jest.mock('../myDayService', () => ({ fetchMyDay: jest.fn() }));

let current: ReturnType<typeof useMyDay>;
const Probe = () => {
  current = useMyDay();
  return null;
};

const waiting = () =>
  opportunity(1, { awaitingReplySince: new Date(Date.now() - 60_000).toISOString() });

const queue = (incomplete = false) => ({
  opportunities: [waiting()],
  appointments: [],
  conversations: [],
  incomplete,
});

const render = async () => {
  let tree!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = TestRenderer.create(<Probe />);
  });
  return tree;
};

describe('useMyDay', () => {
  let tree: TestRenderer.ReactTestRenderer | undefined;

  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    mockSession.accountId = 1;
  });

  afterEach(() => act(() => tree?.unmount()));

  it('loads the queue and remembers a snoozed customer', async () => {
    jest.mocked(fetchMyDay).mockResolvedValue(queue());
    tree = await render();
    expect(current.items).toHaveLength(1);

    await act(async () => current.snooze(current.items[0], 'hour'));
    expect(current.items).toEqual([]);

    act(() => tree?.unmount());
    tree = await render();
    expect(current.items).toEqual([]);
  });

  it('keeps the last queue when a refresh fails', async () => {
    jest
      .mocked(fetchMyDay)
      .mockResolvedValueOnce(queue())
      .mockRejectedValueOnce(new Error('offline'));
    tree = await render();
    await act(async () => current.refresh());
    expect(current.items).toHaveLength(1);
    expect(current.failed).toBe(true);
  });

  it('is ready with a warning when only part of the queue loads', async () => {
    jest.mocked(fetchMyDay).mockResolvedValue(queue(true));
    tree = await render();
    expect(current).toMatchObject({ ready: true, failed: true });
    expect(current.items).toHaveLength(1);
  });

  it('never shows the previous account queue after switching', async () => {
    jest
      .mocked(fetchMyDay)
      .mockResolvedValueOnce(queue())
      .mockRejectedValueOnce(new Error('CRM off'));
    tree = await render();
    mockSession.accountId = 9;
    await act(async () => tree?.update(<Probe />));
    expect(current.items).toEqual([]);
  });
});
