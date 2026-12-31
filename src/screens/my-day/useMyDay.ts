import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId, selectUserId } from '@/store/auth/authSelectors';

import { fetchMockMyDay, MY_DAY_MOCK_COUNT } from './myDayMock';
import { buildMyDay, EMPTY_MARKS, markHandled, markSnoozed, snoozeUntil } from './myDayModel';
import { fetchMyDay, type MyDaySource } from './myDayService';
import { myDayStorageKey, readMarks, writeMarks } from './myDayStorage';
import type { MyDayItem, MyDayMarks, SnoozeChoice } from './myDayTypes';

const TICK_MS = 60_000;
const NO_ITEMS: MyDayItem[] = [];

type Keyed<T> = { key: string; value: T };

export function useMyDay() {
  const accountId = useAppSelector(selectCurrentUserAccountId);
  const userId = useAppSelector(selectUserId);
  const focused = useIsFocused();
  const key = accountId && userId ? myDayStorageKey(Number(accountId), userId) : null;

  const [source, setSource] = useState<Keyed<MyDaySource> | null>(null);
  const [marks, setMarks] = useState<Keyed<MyDayMarks> | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [failed, setFailed] = useState(false);
  const request = useRef(0);
  const latestMarks = useRef<Keyed<MyDayMarks> | null>(null);

  const applyMarks = useCallback((next: Keyed<MyDayMarks>) => {
    latestMarks.current = next;
    setMarks(next);
  }, []);

  useEffect(() => {
    if (!key) return undefined;
    let current = true;
    const saved = MY_DAY_MOCK_COUNT > 0 ? Promise.resolve(EMPTY_MARKS) : readMarks(key, new Date());
    void saved.then(value => {
      if (current) applyMarks({ key, value });
    });
    return () => {
      current = false;
    };
  }, [applyMarks, key]);

  const refresh = useCallback(async () => {
    if (!key || !userId) return;
    request.current += 1;
    const token = request.current;
    try {
      const value =
        MY_DAY_MOCK_COUNT > 0
          ? await fetchMockMyDay(MY_DAY_MOCK_COUNT)
          : await fetchMyDay(userId, new Date());
      if (token !== request.current) return;
      setSource({ key, value });
      setFailed(value.incomplete);
    } catch {
      if (token === request.current) setFailed(true);
    } finally {
      if (token === request.current) setNow(new Date());
    }
  }, [key, userId]);

  useEffect(() => {
    if (!focused) return undefined;
    void refresh();
    const tick = setInterval(() => setNow(new Date()), TICK_MS);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    return () => {
      clearInterval(tick);
      subscription.remove();
    };
  }, [focused, refresh]);

  const updateMarks = useCallback(
    (change: (current: MyDayMarks) => MyDayMarks) => {
      const saved = latestMarks.current;
      if (!key || saved?.key !== key) return;
      const value = change(saved.value);
      applyMarks({ key, value });
      if (MY_DAY_MOCK_COUNT === 0) void writeMarks(key, value);
    },
    [applyMarks, key],
  );

  const complete = useCallback(
    (item: MyDayItem) => updateMarks(current => markHandled(current, item, new Date())),
    [updateMarks],
  );

  const snooze = useCallback(
    (item: MyDayItem, choice: SnoozeChoice) =>
      updateMarks(current =>
        markSnoozed(current, item.conversationId, snoozeUntil(choice, new Date())),
      ),
    [updateMarks],
  );

  const items = useMemo(
    () =>
      key && source?.key === key && marks?.key === key
        ? buildMyDay(source.value, marks.value, now)
        : NO_ITEMS,
    [key, marks, now, source],
  );

  const ready = key !== null && (source?.key === key || failed);

  return { key, items, now, ready, failed, focused, refresh, complete, snooze };
}
