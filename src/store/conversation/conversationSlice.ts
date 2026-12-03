import { createSlice, createEntityAdapter } from '@reduxjs/toolkit';
import { Conversation } from '@/types/Conversation';
import { conversationActions } from './conversationActions';
import { findPendingMessageIndex } from '@/utils/conversationUtils';
import { applyIncomingReplyWindow } from '@/utils/replyWindow';

import { CONTENT_TYPES, MESSAGE_STATUS, MESSAGE_TYPES } from '@/constants';
import { Agent, Message, Team } from '@/types';
import { PendingMessage } from './conversationTypes';

export interface ConversationState {
  meta: {
    mineCount: number;
    unassignedCount: number;
    allCount: number;
  };
  error: string | null;
  isLoadingConversations: boolean;
  isLoadingMessages: boolean;
  isAllConversationsFetched: boolean;
  isAllMessagesFetched: boolean;
  // Whether all messages newer than the loaded set are fetched. False only after
  // a search jump, which loads a window that may sit before the latest messages.
  isAllNewerMessagesFetched: boolean;
  isConversationFetching: boolean;
  isChangingConversationStatus: boolean;
}

export const conversationAdapter = createEntityAdapter<Conversation>();

const initialState = conversationAdapter.getInitialState<ConversationState>({
  meta: {
    mineCount: 0,
    unassignedCount: 0,
    allCount: 0,
  },
  error: null,
  isLoadingConversations: false,
  isAllConversationsFetched: false,
  isLoadingMessages: false,
  isAllMessagesFetched: false,
  isAllNewerMessagesFetched: true,
  isConversationFetching: false,
  isChangingConversationStatus: false,
});

const isOutdatedConversationUpdate = (
  existingConversation: Conversation | undefined,
  incomingConversation: Conversation,
) => {
  const existingUpdatedAt = existingConversation?.updatedAt;
  const incomingUpdatedAt = incomingConversation.updatedAt;

  return (
    typeof existingUpdatedAt === 'number' &&
    typeof incomingUpdatedAt === 'number' &&
    incomingUpdatedAt < existingUpdatedAt
  );
};

const shouldKeepLocalStatusMarker = (
  existingConversation: Conversation | undefined,
  incomingConversation: Conversation,
): existingConversation is Conversation => {
  const localStatusUpdatedAt = existingConversation?.localStatusUpdatedAt;
  const existingUpdatedAt = existingConversation?.updatedAt;
  const incomingUpdatedAt = incomingConversation.updatedAt;

  return (
    typeof localStatusUpdatedAt === 'number' &&
    typeof existingUpdatedAt === 'number' &&
    typeof incomingUpdatedAt === 'number' &&
    localStatusUpdatedAt === existingUpdatedAt &&
    incomingUpdatedAt <= localStatusUpdatedAt
  );
};

const syncPinnedConversations = (
  state: ReturnType<typeof conversationAdapter.getInitialState<ConversationState>>,
  pinnedConversationIds: number[],
) => {
  const pinnedSet = new Set(pinnedConversationIds);
  Object.values(state.entities).forEach(conversation => {
    if (conversation) {
      conversation.pinned = pinnedSet.has(conversation.id);
    }
  });
};

const shouldPreserveLocalStatus = (
  existingConversation: Conversation | undefined,
  incomingConversation: Conversation,
) => {
  return (
    shouldKeepLocalStatusMarker(existingConversation, incomingConversation) &&
    existingConversation?.status !== incomingConversation.status &&
    existingConversation?.localStatusPreviousStatus === incomingConversation.status
  );
};

const preserveLocalStatus = (
  existingConversation: Conversation | undefined,
  incomingConversation: Conversation,
) => {
  if (!shouldKeepLocalStatusMarker(existingConversation, incomingConversation)) {
    return {
      ...incomingConversation,
      localStatusUpdatedAt: undefined,
      localStatusPreviousStatus: undefined,
    };
  }

  if (!shouldPreserveLocalStatus(existingConversation, incomingConversation)) {
    return {
      ...incomingConversation,
      localStatusUpdatedAt: existingConversation?.localStatusUpdatedAt,
      localStatusPreviousStatus: existingConversation?.localStatusPreviousStatus,
    };
  }

  return {
    ...incomingConversation,
    status: existingConversation.status,
    snoozedUntil: existingConversation.snoozedUntil,
    localStatusUpdatedAt: existingConversation.localStatusUpdatedAt,
    localStatusPreviousStatus: existingConversation.localStatusPreviousStatus,
  };
};

const isUnsentLocalMessage = (message: Message) =>
  message.status === MESSAGE_STATUS.SCHEDULED ||
  (message.status === MESSAGE_STATUS.PROGRESS && typeof message.id !== 'number');

const localMessagesToKeep = (held: Message[], incoming: Message[]) => {
  const incomingIds = new Set(incoming.flatMap(message => [message.id, message.echoId]));
  return held.filter(message => {
    if (!isUnsentLocalMessage(message)) return false;
    const echoId = message.echoId ?? message.id;
    return !incomingIds.has(message.id) && !incomingIds.has(echoId);
  });
};

const conversationSlice = createSlice({
  name: 'conversation',
  initialState,
  reducers: {
    clearAllConversations: conversationAdapter.removeAll,
    clearConversationList: state => {
      const kept = Object.values(state.entities).flatMap(conversation => {
        if (!conversation?.messages.some(isUnsentLocalMessage)) return [];
        return [
          {
            ...conversation,
            messages: conversation.messages.map(message => ({ ...message })),
            meta: { ...conversation.meta },
          },
        ];
      });
      conversationAdapter.removeAll(state);
      conversationAdapter.addMany(state, kept);
    },
    removeLocalMessage: (
      state,
      action: { payload: { conversationId: number; messageId: number | string } },
    ) => {
      const conversation = state.entities[action.payload.conversationId];
      if (!conversation) return;
      conversation.messages = conversation.messages.filter(
        message => message.id !== action.payload.messageId,
      );
    },
    markInFlightMessagesScheduled: state => {
      Object.values(state.entities).forEach(conversation => {
        conversation?.messages.forEach(message => {
          if (message.status === MESSAGE_STATUS.PROGRESS && typeof message.id !== 'number') {
            message.status = 'scheduled';
          }
        });
      });
    },
    showCachedConversations: state => {
      state.isLoadingConversations = false;
      state.isConversationFetching = false;
      state.isLoadingMessages = false;
    },
    addConversation: (state, action) => {
      const conversation = action.payload;
      conversationAdapter.addOne(state, conversation);
    },
    updateConversation: (state, action) => {
      const conversation = action.payload as Conversation;
      const conversationIds = conversationAdapter.getSelectors().selectIds(state);
      if (conversationIds.includes(conversation.id)) {
        const existingConversation = state.entities[conversation.id];
        if (isOutdatedConversationUpdate(existingConversation, conversation)) {
          return;
        }

        const { messages, ...conversationAttributes } = preserveLocalStatus(
          existingConversation,
          conversation,
        );
        conversationAdapter.updateOne(state, {
          id: conversation.id,
          changes: conversationAttributes,
        });
      } else {
        conversationAdapter.addOne(state, conversation);
      }
    },
    addOrUpdateMessage: (state, action) => {
      const message = action.payload as PendingMessage | Message;

      const { conversationId } = message;
      if (!conversationId) {
        return;
      }

      const conversation = state.entities[conversationId];

      // If the conversation is not present in the store, we don't need to add the message
      if (!conversation) {
        return;
      }
      if (message.messageType === MESSAGE_TYPES.INCOMING) {
        applyIncomingReplyWindow(conversation, message.createdAt);
      }
      // Check message is already present in the conversation
      const pendingMessageIndex = findPendingMessageIndex(conversation, message);
      if (pendingMessageIndex !== -1) {
        conversation.messages[pendingMessageIndex] = message as Message;
      }
      // If the message is not present in the conversation, add it
      else {
        conversation.messages.push(message as Message);
      }
      conversation.timestamp = message.createdAt;
      conversation.unreadCount = (message as Message).conversation?.unreadCount || 0;
    },
    closeReplyWindow: (state, action: { payload: number }) => {
      const conversation = state.entities[action.payload];
      if (!conversation) return;
      conversation.canReply = false;
    },
    updateConversationLastActivity: (state, action) => {
      const { conversationId, lastActivityAt } = action.payload;
      const conversation = state.entities[conversationId];
      if (!conversation) {
        return;
      }
      conversation.lastActivityAt = lastActivityAt;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(conversationActions.fetchConversations.pending, state => {
        state.error = null;
        state.isLoadingConversations = true;
      })
      .addCase(conversationActions.fetchConversations.fulfilled, (state, { payload }) => {
        const { conversations, meta } = payload;
        const conversationsToUpsert = conversations.filter(
          conversation =>
            !isOutdatedConversationUpdate(state.entities[conversation.id], conversation),
        );
        conversationAdapter.upsertMany(
          state,
          conversationsToUpsert.map(conversation =>
            preserveLocalStatus(state.entities[conversation.id], conversation),
          ),
        );
        state.isLoadingConversations = false;
        state.isAllConversationsFetched = conversations.length < 20 || false;
        state.meta = meta;
      })
      .addCase(conversationActions.fetchConversations.rejected, (state, { error }) => {
        state.isLoadingConversations = false;
      })
      .addCase(conversationActions.fetchConversation.pending, state => {
        state.error = null;
        state.isConversationFetching = true;
      })
      .addCase(conversationActions.fetchConversation.fulfilled, (state, { payload }) => {
        const { conversation } = payload;
        if (isOutdatedConversationUpdate(state.entities[conversation.id], conversation)) {
          state.isConversationFetching = false;
          return;
        }

        conversationAdapter.upsertOne(
          state,
          preserveLocalStatus(state.entities[conversation.id], conversation),
        );
        state.isConversationFetching = false;
        state.isAllMessagesFetched = false;
      })
      .addCase(conversationActions.fetchConversation.rejected, (state, action) => {
        // Ignore responses fenced during an account switch; a fresh fetch is already running.
        if (action.error?.name === 'CanceledError') {
          return;
        }
        state.isConversationFetching = false;
        state.error = state.error || 'Unable to load conversation';
      })
      .addCase(conversationActions.fetchPreviousMessages.pending, state => {
        state.isLoadingMessages = true;
      })
      .addCase(conversationActions.fetchPreviousMessages.fulfilled, (state, action) => {
        const { messages, conversationId, meta: responseMeta } = action.payload;
        if (!state.entities[conversationId]) {
          return;
        }
        const conversation = state.entities[conversationId];
        const { afterId, beforeId, resetMessages } = action.meta.arg;

        if (resetMessages) {
          // Search navigation: replace the list with the target + older window so
          // there is no gap with previously loaded messages. Newer messages are
          // fetched separately and paged in on scroll-down.
          const pending = localMessagesToKeep(conversation.messages, messages);
          conversation.messages = [...messages, ...pending].sort(
            (a, b) => b.createdAt - a.createdAt,
          );
          state.isAllMessagesFetched = messages.length < 20;
          state.isAllNewerMessagesFetched = false;
        } else if (afterId != null) {
          // Load newer: merge, dedupe, sort newest-first.
          messages.forEach(message => {
            if (message.echoId == null) return;
            const index = conversation.messages.findIndex(
              held => held.id === message.echoId || held.echoId === message.echoId,
            );
            if (index !== -1 && isUnsentLocalMessage(conversation.messages[index])) {
              conversation.messages[index] = message;
            }
          });
          const existingIds = new Set<number | string>(
            conversation.messages.map(message => message.id),
          );
          const newMessages = messages.filter(
            message =>
              !existingIds.has(message.id) &&
              (message.echoId == null || !existingIds.has(message.echoId)),
          );
          conversation.messages.push(...newMessages);
          conversation.messages.sort((a, b) => b.createdAt - a.createdAt);
          state.isAllNewerMessagesFetched = messages.length < 20;
        } else {
          // Fetched calls can carry newer statuses.
          const heldIndex = new Map<number | string, number>(
            conversation.messages.map((message, index) => [message.id, index]),
          );
          const unseen: Message[] = [];
          messages.forEach(message => {
            const index = heldIndex.get(message.id);
            const echoIndex = message.echoId == null ? undefined : heldIndex.get(message.echoId);
            if (echoIndex !== undefined && isUnsentLocalMessage(conversation.messages[echoIndex])) {
              conversation.messages[echoIndex] = message;
              return;
            }
            if (index === undefined) {
              unseen.push(message);
            } else if (message.contentType === CONTENT_TYPES.VOICE_CALL) {
              conversation.messages[index] = message;
            }
          });
          conversation.messages.unshift(...unseen);
          state.isAllMessagesFetched = messages.length < 20 || false;
          // A first load (no beforeId) lands on the latest messages.
          if (beforeId == null) {
            state.isAllNewerMessagesFetched = true;
          }
        }

        conversation.meta = {
          ...conversation.meta,
          ...responseMeta,
        };
        state.isLoadingMessages = false;
      })
      .addCase(conversationActions.fetchPreviousMessages.rejected, state => {
        state.isLoadingMessages = false;
      })
      .addCase(conversationActions.toggleConversationStatus.pending, (state, action) => {
        state.isChangingConversationStatus = true;
      })
      .addCase(conversationActions.toggleConversationStatus.fulfilled, (state, { payload }) => {
        const { conversationId, currentStatus, snoozedUntil } = payload;
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        conversation.localStatusPreviousStatus = conversation.status;
        conversation.status = currentStatus;
        conversation.snoozedUntil = snoozedUntil;
        conversation.localStatusUpdatedAt = conversation.updatedAt;
        state.isChangingConversationStatus = false;
      })
      .addCase(conversationActions.toggleConversationStatus.rejected, state => {
        state.isChangingConversationStatus = false;
      })
      .addCase(conversationActions.updateCustomAttributes.fulfilled, (state, { payload }) => {
        const conversation = state.entities[payload.conversationId];
        if (conversation) {
          conversation.customAttributes = payload.customAttributes;
        }
      })
      .addCase(conversationActions.assignConversation.fulfilled, (state, action) => {
        const conversation = state.entities[action.meta.arg.conversationId];
        if (!conversation) return;
        const { assignee, team } = action.payload as {
          assignee?: Agent | null;
          team?: Team | null;
        };
        if ('assigneeId' in action.meta.arg) {
          conversation.meta.assignee = assignee as Agent;
        }
        if ('teamId' in action.meta.arg) {
          conversation.meta.team = team ?? null;
        }
      })
      .addCase(conversationActions.bulkAction.fulfilled, (state, action) => {
        const { ids, fields, labels } = action.payload;
        ids.forEach(id => {
          const conversation = state.entities[id];
          if (!conversation) return;
          if (fields?.status) conversation.status = fields.status;
          if (fields && 'assignee_id' in fields) {
            conversation.meta.assignee = fields.assignee_id
              ? ({ id: fields.assignee_id, name: conversation.meta?.assignee?.name ?? '' } as Agent)
              : (null as unknown as Agent);
          }
          if (fields?.team_id) {
            conversation.meta.team = {
              id: fields.team_id,
              name: conversation.meta?.team?.name ?? '',
              description: null,
              allowAutoAssign: false,
              accountId: conversation.accountId,
              isMember: false,
            };
          }
          if (labels?.add?.length) {
            conversation.labels = [...new Set([...(conversation.labels ?? []), ...labels.add])];
          }
        });
      })
      .addCase(conversationActions.togglePriority.fulfilled, (state, action) => {
        const { conversationId, priority } = action.payload as {
          conversationId: number;
          priority: Conversation['priority'] | 'none';
        };
        const conversation = state.entities[conversationId];
        if (!conversation) return;
        conversation.priority = priority === 'none' ? null : priority;
      })
      .addCase(conversationActions.addOrUpdateConversationLabels.fulfilled, (state, action) => {
        const { conversationId, labels } = action.payload as {
          conversationId: number;
          labels: string[];
        };
        const conversation = state.entities[conversationId];
        if (!conversation) return;
        conversation.labels = labels;
      })
      .addCase(conversationActions.muteConversation.fulfilled, (state, action) => {
        const { conversationId } = action.payload;
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        conversation.muted = true;
      })
      .addCase(conversationActions.unmuteConversation.fulfilled, (state, action) => {
        const { conversationId } = action.payload;
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        conversation.muted = false;
      })
      .addCase(conversationActions.deleteConversation.fulfilled, (state, action) => {
        conversationAdapter.removeOne(state, action.payload.conversationId);
      })
      .addCase(conversationActions.pinConversation.fulfilled, (state, action) => {
        syncPinnedConversations(state, action.payload.pinnedConversationIds);
      })
      .addCase(conversationActions.unpinConversation.fulfilled, (state, action) => {
        syncPinnedConversations(state, action.payload.pinnedConversationIds);
      })
      .addCase(conversationActions.markMessagesUnread.fulfilled, (state, action) => {
        const { conversationId, unreadCount, agentLastSeenAt } = action.payload;
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        conversation.unreadCount = unreadCount;
        conversation.agentLastSeenAt = agentLastSeenAt;
      })
      .addCase(conversationActions.markMessageRead.fulfilled, (state, action) => {
        const { conversationId, agentLastSeenAt, unreadCount } = action.payload;
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        conversation.unreadCount = unreadCount;
        conversation.agentLastSeenAt = agentLastSeenAt;
      })
      .addCase(conversationActions.translateMessage.fulfilled, (state, action) => {
        const { conversationId, messageId, targetLanguage, content } = action.payload;
        if (!content) {
          return;
        }
        const conversation = state.entities[conversationId];
        if (!conversation) {
          return;
        }
        const messageIndex = conversation.messages.findIndex(m => m.id === messageId);
        if (messageIndex !== -1) {
          const message = conversation.messages[messageIndex];
          const existing =
            message.contentAttributes ?? ({} as NonNullable<Message['contentAttributes']>);
          conversation.messages[messageIndex] = {
            ...message,
            contentAttributes: {
              ...existing,
              translations: {
                ...existing.translations,
                [targetLanguage]: content,
              },
            },
          };
        }
      });
  },
});

export const {
  clearAllConversations,
  clearConversationList,
  removeLocalMessage,
  markInFlightMessagesScheduled,
  showCachedConversations,
  updateConversation,
  updateConversationLastActivity,
  addOrUpdateMessage,
  addConversation,
  closeReplyWindow,
} = conversationSlice.actions;

export default conversationSlice.reducer;
