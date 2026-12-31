import { createDraftSafeSelector, createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/store';
import type { Message } from '@/types';
import { conversationAdapter } from './conversationSlice';
import { FilterState } from '@/store/conversation/conversationFilterSlice';
import { shouldApplyFilters } from '@/utils/conversationUtils';
import { MESSAGE_TYPES } from '@/constants';
import { compareConversations } from '@/store/conversation/conversationSort';

export const selectConversationsState = (state: RootState) => state.conversations;

export const {
  selectAll: selectAllConversations,
  selectById: selectConversationById,
  selectIds: selectConversationIds,
} = conversationAdapter.getSelectors<RootState>(selectConversationsState);

export const selectConversationsLoading = createSelector(
  selectConversationsState,
  state => state.isLoadingConversations,
);

export const selectConversationError = createSelector(
  selectConversationsState,
  state => state.error,
);

export const selectConversationFetching = createSelector(
  selectConversationsState,
  state => state.isConversationFetching,
);

export const selectIsAllConversationsFetched = createSelector(
  selectConversationsState,
  state => state.isAllConversationsFetched,
);

export const selectIsAllMessagesFetched = createSelector(
  selectConversationsState,
  state => state.isAllMessagesFetched,
);

export const selectIsAllNewerMessagesFetched = createSelector(
  selectConversationsState,
  state => state.isAllNewerMessagesFetched,
);

export const selectIsLoadingMessages = createSelector(
  selectConversationsState,
  state => state.isLoadingMessages,
);

export const getFilteredConversations = createDraftSafeSelector(
  [
    selectAllConversations,
    (_, filters: FilterState) => filters,
    (_, __, userId: number | undefined) => userId,
  ],
  (conversations, filters, userId) => {
    const { assignee_type: assigneeType, sort_by: sortBy } = filters;

    const filtered = conversations.filter(conversation => {
      if (!conversation || !shouldApplyFilters(conversation, filters)) return false;
      const assignee = conversation.meta?.assignee;
      if (assigneeType === 'me') {
        return !!assignee && userId != null && Number(assignee.id) === Number(userId);
      }
      return assigneeType !== 'unassigned' || !assignee;
    });

    return filtered.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return compareConversations(sortBy, a, b);
    });
  },
);

function selectStoredMessages(state: RootState, { conversationId }: { conversationId: number }) {
  return selectConversationById(state, conversationId)?.messages;
}

const selectMessageIndex = createDraftSafeSelector([selectStoredMessages], messages => {
  const byId = new Map<Message['id'], Message>();
  if (!messages) return byId;

  const sorted = messages.slice().sort((a, b) => a.createdAt - b.createdAt);
  for (let index = sorted.length - 1; index >= 0; index--) {
    const message = sorted[index];
    if (!byId.has(message.id)) byId.set(message.id, message);
  }
  return byId;
});

export const getMessagesByConversationId = createDraftSafeSelector([selectMessageIndex], byId =>
  Array.from(byId.values()),
);

export function selectMessageById(state: RootState, conversationId: number, messageId: number) {
  return selectMessageIndex(state, { conversationId }).get(messageId);
}

export const getLastEmailInSelectedChat = createDraftSafeSelector(
  [selectStoredMessages],
  messages => {
    if (!messages) return undefined;
    for (let index = messages.length - 1; index >= 0; index--) {
      const message = messages[index];
      const { contentAttributes, messageType } = message;
      const isIncomingOrOutgoing =
        messageType === MESSAGE_TYPES.OUTGOING || messageType === MESSAGE_TYPES.INCOMING;
      if (contentAttributes?.email?.from && isIncomingOrOutgoing) return message;
    }
    return undefined;
  },
);
