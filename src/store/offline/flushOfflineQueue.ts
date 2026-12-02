import { createAsyncThunk } from '@reduxjs/toolkit';

import type { RootState } from '@/store';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectAllConversations } from '@/store/conversation/conversationSelectors';
import { ConversationService } from '@/store/conversation/conversationService';
import { MESSAGE_STATUS } from '@/constants';
import { isTransportError } from '@/utils/sentryUtils';

import { getIsOnline } from './networkReachability';
import {
  removeOutboxEntry,
  selectOutboxEntries,
  type OfflineOutboxEntry,
} from './offlineOutboxSlice';

const isQueuedMessage = (status: string | undefined, id: number | string) =>
  status === MESSAGE_STATUS.SCHEDULED ||
  (status === MESSAGE_STATUS.PROGRESS && typeof id !== 'number');

let flushing = false;

const replay = async (entry: OfflineOutboxEntry) => {
  switch (entry.kind) {
    case 'status':
      await ConversationService.toggleConversationStatus(entry.payload);
      return;
    case 'assign':
      await ConversationService.assignConversation(entry.payload);
      return;
    case 'priority':
      await ConversationService.togglePriority(entry.payload);
      return;
    case 'labels':
      await ConversationService.addOrUpdateConversationLabels(entry.payload);
      return;
    case 'mute':
      await ConversationService.muteConversation(entry.payload);
      return;
    case 'unmute':
      await ConversationService.unmuteConversation(entry.payload);
      return;
    case 'pin':
      await ConversationService.pinConversation(entry.payload);
      return;
    case 'unpin':
      await ConversationService.unpinConversation(entry.payload);
      return;
    case 'read':
      await ConversationService.markMessageRead(entry.payload);
      return;
    case 'unread':
      await ConversationService.markMessagesUnread(entry.payload);
      return;
    case 'bulk':
      await ConversationService.bulkAction(entry.payload);
      return;
  }
};

export const flushOfflineQueue = createAsyncThunk(
  'offline/flushQueue',
  async (_, { dispatch, getState }) => {
    if (flushing || !getIsOnline()) return;
    flushing = true;
    try {
      const state = getState() as RootState;
      const messages = selectAllConversations(state)
        .flatMap(conversation => conversation.messages)
        .filter(message => isQueuedMessage(message.status, message.id))
        .sort((left, right) => left.createdAt - right.createdAt);

      for (const message of messages) {
        if (!getIsOnline()) return;
        await dispatch(conversationActions.retryMessage(message));
      }

      const entries = selectOutboxEntries(getState() as RootState);
      for (const entry of entries) {
        if (!getIsOnline()) return;
        try {
          await replay(entry);
          dispatch(removeOutboxEntry(entry.id));
        } catch (error) {
          if (isTransportError(error)) return;
          dispatch(removeOutboxEntry(entry.id));
        }
      }
    } finally {
      flushing = false;
    }
  },
);
