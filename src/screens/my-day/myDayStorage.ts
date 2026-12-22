import AsyncStorage from '@react-native-async-storage/async-storage';

import { EMPTY_MARKS, pruneMarks } from './myDayModel';
import type { MyDayMarks } from './myDayTypes';

const STORAGE_PREFIX = 'myDay';

export function myDayStorageKey(accountId: number, userId: number) {
  return `${STORAGE_PREFIX}:${accountId}:${userId}`;
}

function timestamps(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
}

export async function readMarks(key: string, now: Date): Promise<MyDayMarks> {
  try {
    const parsed: unknown = JSON.parse((await AsyncStorage.getItem(key)) ?? '{}');
    if (!parsed || typeof parsed !== 'object') return EMPTY_MARKS;
    const stored = parsed as { snoozed?: unknown; handled?: unknown };
    return pruneMarks(
      { snoozed: timestamps(stored.snoozed), handled: timestamps(stored.handled) },
      now,
    );
  } catch {
    return EMPTY_MARKS;
  }
}

export async function writeMarks(key: string, marks: MyDayMarks): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(marks));
  } catch {
    return;
  }
}
