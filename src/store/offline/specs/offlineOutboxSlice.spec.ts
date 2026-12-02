import reducer, { enqueueOutbox } from '@/store/offline/offlineOutboxSlice';

const status = (id: string, conversationStatus: 'open' | 'resolved') =>
  enqueueOutbox({
    id,
    kind: 'status',
    payload: {
      conversationId: 4,
      payload: { status: conversationStatus, snoozed_until: null },
    },
  });

describe('offline outbox', () => {
  it('replaces an older action of the same kind on the same conversation', () => {
    let state = reducer(undefined, { type: 'init' });
    state = reducer(state, status('first', 'open'));
    state = reducer(state, status('second', 'resolved'));

    expect(state.entries).toEqual([
      expect.objectContaining({
        id: 'second',
        payload: expect.objectContaining({
          payload: expect.objectContaining({ status: 'resolved' }),
        }),
      }),
    ]);
  });

  it('keeps assignee and team updates as separate items', () => {
    let state = reducer(undefined, { type: 'init' });
    state = reducer(
      state,
      enqueueOutbox({
        id: 'agent',
        kind: 'assign',
        payload: { conversationId: 4, assigneeId: 7 },
      }),
    );
    state = reducer(
      state,
      enqueueOutbox({
        id: 'team',
        kind: 'assign',
        payload: { conversationId: 4, teamId: 3 },
      }),
    );

    expect(state.entries.map(entry => entry.id)).toEqual(['agent', 'team']);
  });
});
