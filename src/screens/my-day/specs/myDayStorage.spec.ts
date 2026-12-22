import AsyncStorage from '@react-native-async-storage/async-storage';

import { EMPTY_MARKS } from '../myDayModel';
import { myDayStorageKey, readMarks, writeMarks } from '../myDayStorage';
import { NOW } from './fixtures';

const LATER = NOW.getTime() + 1000;

describe('my day storage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
  });

  it('keeps marks separate for each account and user', async () => {
    const marks = { snoozed: { 1: LATER }, handled: {} };
    await writeMarks(myDayStorageKey(1, 2), marks);
    expect(await readMarks(myDayStorageKey(1, 2), NOW)).toEqual(marks);
    expect(await readMarks(myDayStorageKey(3, 2), NOW)).toEqual(EMPTY_MARKS);
  });

  it('starts clean when the stored value is broken', async () => {
    await AsyncStorage.setItem(myDayStorageKey(1, 2), '{broken');
    expect(await readMarks(myDayStorageKey(1, 2), NOW)).toEqual(EMPTY_MARKS);
  });
});
