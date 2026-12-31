import conversationReducer, {
  addConversation,
  addOrUpdateMessage,
  clearConversationList,
  closeReplyWindow,
  updateConversation,
} from '../conversationSlice';
import type { Message } from '@/types/Message';
import { conversation } from './conversationMockData';
import { conversationActions } from '../conversationActions';
import { MESSAGE_STATUS, MESSAGE_TYPES } from '@/constants';

jest.mock('react-native-blob-util', () => ({ fetch: jest.fn() }));

describe('conversation reducer', () => {
  it('ignores outdated conversation updates', () => {
    const initialConversation = {
      ...conversation,
      status: 'resolved' as const,
      updatedAt: 200,
    };

    const outdatedConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(state, updateConversation(outdatedConversation));

    expect(state.entities[conversation.id]?.status).toBe('resolved');
    expect(state.entities[conversation.id]?.updatedAt).toBe(200);
  });

  it('keeps resolved status while merging same-second updates after status toggle', () => {
    const initialConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    const staleConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
      labels: ['billing'],
      priority: 'high' as const,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(
      state,
      conversationActions.toggleConversationStatus.fulfilled(
        {
          conversationId: conversation.id,
          currentStatus: 'resolved',
          snoozedUntil: null,
        },
        'request-id',
        {
          conversationId: conversation.id,
          payload: { status: 'resolved', snoozed_until: null },
        },
      ),
    );
    state = conversationReducer(state, updateConversation(staleConversation));

    expect(state.entities[conversation.id]?.status).toBe('resolved');
    expect(state.entities[conversation.id]?.updatedAt).toBe(100);
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBe(100);
    expect(state.entities[conversation.id]?.labels).toEqual(['billing']);
    expect(state.entities[conversation.id]?.priority).toBe('high');
  });

  it('finishes a status change of a conversation that is not loaded', () => {
    const payload = { status: 'resolved' as const, snoozed_until: null };
    let state = conversationReducer(
      undefined,
      conversationActions.toggleConversationStatus.pending('request-id', {
        conversationId: 99,
        payload,
      }),
    );
    expect(state.isChangingConversationStatus).toBe(true);

    state = conversationReducer(
      state,
      conversationActions.toggleConversationStatus.fulfilled(
        { conversationId: 99, currentStatus: 'resolved', snoozedUntil: null },
        'request-id',
        { conversationId: 99, payload },
      ),
    );
    expect(state.isChangingConversationStatus).toBe(false);
  });

  it('keeps the status guard after same-second server confirmation', () => {
    const initialConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    const serverConfirmation = {
      ...conversation,
      status: 'resolved' as const,
      updatedAt: 100,
      labels: ['confirmed'],
    };

    const staleConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
      labels: ['stale'],
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(
      state,
      conversationActions.toggleConversationStatus.fulfilled(
        {
          conversationId: conversation.id,
          currentStatus: 'resolved',
          snoozedUntil: null,
        },
        'request-id',
        {
          conversationId: conversation.id,
          payload: { status: 'resolved', snoozed_until: null },
        },
      ),
    );

    state = conversationReducer(state, updateConversation(serverConfirmation));

    expect(state.entities[conversation.id]?.status).toBe('resolved');
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBe(100);
    expect(state.entities[conversation.id]?.localStatusPreviousStatus).toBe('open');
    expect(state.entities[conversation.id]?.labels).toEqual(['confirmed']);

    state = conversationReducer(state, updateConversation(staleConversation));

    expect(state.entities[conversation.id]?.status).toBe('resolved');
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBe(100);
    expect(state.entities[conversation.id]?.localStatusPreviousStatus).toBe('open');
    expect(state.entities[conversation.id]?.labels).toEqual(['stale']);
  });

  it('accepts equal-timestamp status updates that are not stale pre-toggle echoes', () => {
    const initialConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    const serverConversation = {
      ...conversation,
      status: 'pending' as const,
      updatedAt: 100,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(
      state,
      conversationActions.toggleConversationStatus.fulfilled(
        {
          conversationId: conversation.id,
          currentStatus: 'resolved',
          snoozedUntil: null,
        },
        'request-id',
        {
          conversationId: conversation.id,
          payload: { status: 'resolved', snoozed_until: null },
        },
      ),
    );

    state = conversationReducer(state, updateConversation(serverConversation));

    expect(state.entities[conversation.id]?.status).toBe('pending');
    expect(state.entities[conversation.id]?.updatedAt).toBe(100);
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBe(100);
    expect(state.entities[conversation.id]?.localStatusPreviousStatus).toBe('open');
  });

  it('accepts newer server status updates after a local status toggle', () => {
    const initialConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    const newerConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 201,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(
      state,
      conversationActions.toggleConversationStatus.fulfilled(
        {
          conversationId: conversation.id,
          currentStatus: 'resolved',
          snoozedUntil: null,
        },
        'request-id',
        {
          conversationId: conversation.id,
          payload: { status: 'resolved', snoozed_until: null },
        },
      ),
    );
    state = conversationReducer(state, updateConversation(newerConversation));

    expect(state.entities[conversation.id]?.status).toBe('open');
    expect(state.entities[conversation.id]?.updatedAt).toBe(201);
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBeUndefined();
    expect(state.entities[conversation.id]?.localStatusPreviousStatus).toBeUndefined();
  });

  it('does not let client-clock local markers block server status updates', () => {
    const initialConversation = {
      ...conversation,
      status: 'resolved' as const,
      updatedAt: 100,
      localStatusUpdatedAt: Date.now(),
    };

    const serverConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 101,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(state, updateConversation(serverConversation));

    expect(state.entities[conversation.id]?.status).toBe('open');
    expect(state.entities[conversation.id]?.updatedAt).toBe(101);
    expect(state.entities[conversation.id]?.localStatusUpdatedAt).toBeUndefined();
    expect(state.entities[conversation.id]?.localStatusPreviousStatus).toBeUndefined();
  });

  it('ignores outdated conversations from list fetches', () => {
    const initialConversation = {
      ...conversation,
      status: 'resolved' as const,
      updatedAt: 200,
    };

    const staleConversation = {
      ...conversation,
      status: 'open' as const,
      updatedAt: 100,
    };

    let state = conversationReducer(undefined, addConversation(initialConversation));
    state = conversationReducer(
      state,
      conversationActions.fetchConversations.fulfilled(
        {
          conversations: [staleConversation],
          meta: {
            mineCount: 1,
            unassignedCount: 1,
            allCount: 1,
          },
        },
        'request-id',
        {
          status: 'open',
          assigneeType: 'all',
          page: 1,
          sortBy: 'latest',
        },
      ),
    );

    expect(state.entities[conversation.id]?.status).toBe('resolved');
    expect(state.entities[conversation.id]?.updatedAt).toBe(200);
  });

  it('removes a deleted conversation', () => {
    let state = conversationReducer(undefined, addConversation(conversation));
    state = conversationReducer(
      state,
      conversationActions.deleteConversation.fulfilled(
        { conversationId: conversation.id },
        'request-id',
        { conversationId: conversation.id },
      ),
    );

    expect(state.entities[conversation.id]).toBeUndefined();
  });
});

describe('fetchPreviousMessages first load', () => {
  const message = (id: number, content: string, contentType = 'text') =>
    ({ id, content, contentType, createdAt: id * 100 }) as unknown as Message;

  const load = (held: Message[], fetched: Message[]) => {
    let state = conversationReducer(
      undefined,
      addConversation({ ...conversation, messages: held }),
    );
    state = conversationReducer(
      state,
      conversationActions.fetchPreviousMessages.fulfilled(
        { messages: fetched, conversationId: conversation.id, meta: {} } as never,
        'request-id',
        { conversationId: conversation.id } as never,
      ),
    );
    return state.entities[conversation.id]?.messages ?? [];
  };

  it('prepends only unseen messages and keeps the held order', () => {
    const messages = load(
      [message(3, 'held three'), message(4, 'held four')],
      [message(1, 'one'), message(3, 'fetched three')],
    );

    expect(messages.map(m => m.id)).toEqual([1, 3, 4]);
    expect(messages[1].content).toBe('held three');
  });

  it('takes the fetched copy of a call message whose status moved on', () => {
    const messages = load(
      [message(5, 'ringing', 'voice_call')],
      [message(5, 'ended', 'voice_call')],
    );

    expect(messages.map(m => m.content)).toEqual(['ended']);
  });

  it('keeps a scheduled message when the server replaces the window', () => {
    const scheduled = {
      id: 'temp',
      echoId: 'temp',
      status: MESSAGE_STATUS.SCHEDULED,
      content: 'oi',
      createdAt: 9,
    } as unknown as Message;
    let state = conversationReducer(
      undefined,
      addConversation({ ...conversation, messages: [scheduled] }),
    );
    state = conversationReducer(
      state,
      conversationActions.fetchPreviousMessages.fulfilled(
        { messages: [message(1, 'one')], conversationId: conversation.id, meta: {} } as never,
        'request-id',
        { conversationId: conversation.id, resetMessages: true } as never,
      ),
    );

    expect(state.entities[conversation.id]?.messages.map(item => item.id)).toEqual([1, 'temp']);
  });

  it('replaces the scheduled copy when the server message carries the same echo', () => {
    const scheduled = {
      id: 'temp',
      echoId: 'temp',
      status: MESSAGE_STATUS.SCHEDULED,
      content: 'oi',
      createdAt: 9,
    } as unknown as Message;
    const messages = load([scheduled], [{ ...message(8, 'oi'), echoId: 'temp' } as Message]);

    expect(messages.map(item => item.id)).toEqual([8]);
  });
});

describe('reply window', () => {
  const incoming = (createdAt: number) =>
    ({
      id: createdAt,
      conversationId: conversation.id,
      messageType: MESSAGE_TYPES.INCOMING,
      createdAt,
      content: 'oi',
    }) as unknown as Message;

  it('extends the window from a newer incoming message', () => {
    let state = conversationReducer(
      undefined,
      addConversation({
        ...conversation,
        canReply: false,
        replyWindowSeconds: 86400,
        replyWindowExpiresAt: 1000,
      }),
    );

    state = conversationReducer(state, addOrUpdateMessage(incoming(5000)));

    expect(state.entities[conversation.id]?.canReply).toBe(true);
    expect(state.entities[conversation.id]?.replyWindowExpiresAt).toBe(5000 + 86400);
  });

  it('keeps the current window when an older incoming message arrives', () => {
    let state = conversationReducer(
      undefined,
      addConversation({
        ...conversation,
        canReply: false,
        replyWindowSeconds: 86400,
        replyWindowExpiresAt: 200000,
      }),
    );

    state = conversationReducer(state, addOrUpdateMessage(incoming(1000)));

    expect(state.entities[conversation.id]?.canReply).toBe(false);
    expect(state.entities[conversation.id]?.replyWindowExpiresAt).toBe(200000);
    expect(state.entities[conversation.id]?.messages).toHaveLength(1);
  });

  it('closes the window when the countdown finishes', () => {
    let state = conversationReducer(
      undefined,
      addConversation({ ...conversation, canReply: true, replyWindowExpiresAt: 10 }),
    );

    state = conversationReducer(state, closeReplyWindow(conversation.id));

    expect(state.entities[conversation.id]?.canReply).toBe(false);
  });
});

describe('clearConversationList', () => {
  it('keeps conversations that still have a message waiting to send', () => {
    const scheduled = {
      id: 'temp',
      status: MESSAGE_STATUS.SCHEDULED,
      createdAt: 1,
    } as unknown as Message;
    let state = conversationReducer(
      undefined,
      addConversation({ ...conversation, messages: [scheduled] }),
    );

    state = conversationReducer(state, clearConversationList());

    expect(state.ids).toEqual([conversation.id]);
  });

  it('removes conversations that are already synced', () => {
    let state = conversationReducer(undefined, addConversation(conversation));

    state = conversationReducer(state, clearConversationList());

    expect(state.ids).toEqual([]);
  });
});
