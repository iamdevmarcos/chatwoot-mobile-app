import type { RootState } from '@/store';
import { MESSAGE_TYPES } from '@/constants';
import type { Conversation, Message } from '@/types';
import {
  getFilteredConversations,
  getLastEmailInSelectedChat,
  getMessagesByConversationId,
  selectMessageById,
  selectAllConversations,
} from '../conversationSelectors';
import { defaultFilterState } from '../conversationFilterSlice';
import { conversation } from './conversationMockData';

const buildState = (entities: Record<number, Conversation | undefined>) =>
  ({
    conversations: {
      ids: Object.keys(entities).map(Number),
      entities,
    },
  }) as unknown as RootState;

describe('getFilteredConversations', () => {
  const assignedToMe = { ...conversation, id: 1 };
  const userId = assignedToMe.meta.assignee.id;

  it('skips ids without a record', () => {
    const state = buildState({ 1: assignedToMe, 2: undefined });

    expect(getFilteredConversations(state, defaultFilterState, userId)).toEqual([assignedToMe]);
  });

  it('skips records without meta', () => {
    const withoutMeta = { ...conversation, id: 3, meta: undefined } as unknown as Conversation;
    const state = buildState({ 1: assignedToMe, 3: withoutMeta });
    const mineFilters = { ...defaultFilterState, assignee_type: 'me' };

    expect(getFilteredConversations(state, mineFilters, userId)).toEqual([assignedToMe]);
  });

  it('treats a record without meta as unassigned', () => {
    const withoutMeta = { ...conversation, id: 3, meta: undefined } as unknown as Conversation;
    const state = buildState({ 1: assignedToMe, 3: withoutMeta });
    const filters = { ...defaultFilterState, assignee_type: 'unassigned' };

    expect(getFilteredConversations(state, filters, userId)).toEqual([withoutMeta]);
  });

  it('keeps pinned conversations first and sorts matches within the selected inbox', () => {
    const pinned = { ...conversation, id: 1, pinned: true, lastActivityAt: 1 };
    const older = { ...conversation, id: 2, lastActivityAt: 2 };
    const newer = { ...conversation, id: 3, lastActivityAt: 3 };
    const state = buildState({
      1: pinned,
      2: older,
      3: newer,
      4: { ...pinned, id: 4, status: 'resolved' },
      5: { ...pinned, id: 5, inboxId: 2 },
    });
    const filters = { ...defaultFilterState, assignee_type: 'me', inbox_id: '1' };

    expect(getFilteredConversations(state, filters, userId)).toEqual([pinned, newer, older]);
    expect(getFilteredConversations(state, filters, undefined)).toEqual([]);
  });

  it('leaves the memoized source array unsorted', () => {
    const older = { ...conversation, id: 1, lastActivityAt: 1 };
    const newer = { ...conversation, id: 2, lastActivityAt: 2 };
    const state = buildState({ 1: older, 2: newer });
    const source = selectAllConversations(state);

    getFilteredConversations(state, defaultFilterState, userId);

    expect(source.map(({ id }) => id)).toEqual([1, 2]);
  });
});

const buildMessage = (overrides: Partial<Message>): Message =>
  ({
    ...conversation.lastNonActivityMessage,
    ...overrides,
  }) as Message;

const stateWithMessages = (messages: Message[]): RootState =>
  ({
    conversations: {
      ids: [conversation.id],
      entities: {
        [conversation.id]: { ...conversation, messages } as Conversation,
      },
    },
  }) as unknown as RootState;

describe('conversation messages', () => {
  const params = { conversationId: conversation.id };

  it('keeps the newest copy of each ID and reverses ties without sorting the store', () => {
    const older = buildMessage({ id: 1, createdAt: 1 });
    const first = buildMessage({ id: 2, createdAt: 2 });
    const newer = buildMessage({ id: 1, createdAt: 2 });
    const last = buildMessage({ id: 2, createdAt: 2, content: 'latest copy' });
    const messages = [first, older, newer, last];
    const state = stateWithMessages(messages);

    expect(getMessagesByConversationId(state, params)).toEqual([last, newer]);
    expect(selectMessageById(state, conversation.id, first.id)).toBe(last);
    expect(messages).toEqual([first, older, newer, last]);
  });

  it('shares the list across metadata changes and invalidates it on message updates', () => {
    const original = buildMessage({ id: 1, createdAt: 1, status: 'sent' });
    const messages = [original];
    const list = getMessagesByConversationId(stateWithMessages(messages), params);
    const changed = buildState({
      [conversation.id]: { ...conversation, messages, unreadCount: 10 },
    });
    expect(getMessagesByConversationId(changed, { ...params })).toBe(list);

    const updated = { ...original, status: 'read' as const };
    const refreshed = stateWithMessages([updated]);
    expect(getMessagesByConversationId(refreshed, params)).toEqual([updated]);
    expect(selectMessageById(refreshed, conversation.id, original.id)).toBe(updated);
  });

  it('does not reuse a message from another conversation or an unloaded page', () => {
    const state = stateWithMessages([buildMessage({ id: 1, createdAt: 1 })]);
    expect(selectMessageById(state, conversation.id, 2)).toBeUndefined();
    expect(selectMessageById(state, conversation.id + 1, 1)).toBeUndefined();
    expect(getMessagesByConversationId(buildState({}), params)).toEqual([]);
  });
});

describe('getLastEmailInSelectedChat', () => {
  const params = { conversationId: conversation.id };

  it('returns undefined when the conversation is not in the store', () => {
    const emptyState = { conversations: { ids: [], entities: {} } } as unknown as RootState;

    expect(getLastEmailInSelectedChat(emptyState, { conversationId: 999 })).toBeUndefined();
  });

  it('returns undefined when no message carries email attributes', () => {
    const messages = [
      buildMessage({ id: 1, messageType: MESSAGE_TYPES.INCOMING, contentAttributes: null }),
      buildMessage({ id: 2, messageType: MESSAGE_TYPES.OUTGOING, contentAttributes: null }),
    ];

    expect(getLastEmailInSelectedChat(stateWithMessages(messages), params)).toBeUndefined();
  });

  it('returns the most recent incoming or outgoing message that has email.from', () => {
    const older = buildMessage({
      id: 1,
      messageType: MESSAGE_TYPES.INCOMING,
      contentAttributes: { email: { subject: 'first', from: ['a@example.test'] } },
    } as Partial<Message>);
    const newer = buildMessage({
      id: 2,
      messageType: MESSAGE_TYPES.OUTGOING,
      contentAttributes: { email: { subject: 'second', from: ['b@example.test'] } },
    } as Partial<Message>);

    const result = getLastEmailInSelectedChat(stateWithMessages([older, newer]), params);

    expect(result?.id).toBe(2);
  });

  it('ignores activity messages even when they carry email attributes', () => {
    const activity = buildMessage({
      id: 3,
      messageType: MESSAGE_TYPES.ACTIVITY,
      contentAttributes: { email: { subject: 'activity', from: ['c@example.test'] } },
    } as Partial<Message>);

    expect(getLastEmailInSelectedChat(stateWithMessages([activity]), params)).toBeUndefined();
  });
});
