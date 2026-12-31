import { selectAllInboxes, selectInboxById } from '../inboxSelectors';
import { RootState } from '@/store';
import { inbox } from './inboxMockData';

describe('Inbox Selectors', () => {
  const mockState = {
    inboxes: {
      ids: [inbox.id],
      entities: { [inbox.id]: inbox },
    },
  } as RootState;

  it('should select all inboxes', () => {
    expect(selectAllInboxes(mockState)).toEqual([inbox]);
  });

  it('returns undefined for a missing inbox', () => {
    expect(selectInboxById(mockState, inbox.id + 1)).toBeUndefined();
  });

  it('should select inbox by id', () => {
    expect(selectInboxById(mockState, inbox.id)).toEqual(inbox);
  });
});
