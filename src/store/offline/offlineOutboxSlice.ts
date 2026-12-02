import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { RootState } from '@/store';
import type {
  AssigneePayload,
  BulkActionPayload,
  ConversationLabelPayload,
  MarkMessageReadPayload,
  MarkMessagesUnreadPayload,
  MuteOrUnmuteConversationPayload,
  PinConversationPayload,
  ToggleConversationStatusPayload,
  TogglePriorityPayload,
} from '@/store/conversation/conversationTypes';

export type OfflineOutboxEntry =
  | { id: string; kind: 'status'; payload: ToggleConversationStatusPayload }
  | { id: string; kind: 'assign'; payload: AssigneePayload }
  | { id: string; kind: 'priority'; payload: TogglePriorityPayload }
  | { id: string; kind: 'labels'; payload: ConversationLabelPayload }
  | { id: string; kind: 'mute'; payload: MuteOrUnmuteConversationPayload }
  | { id: string; kind: 'unmute'; payload: MuteOrUnmuteConversationPayload }
  | { id: string; kind: 'pin'; payload: PinConversationPayload }
  | { id: string; kind: 'unpin'; payload: PinConversationPayload }
  | { id: string; kind: 'read'; payload: MarkMessageReadPayload }
  | { id: string; kind: 'unread'; payload: MarkMessagesUnreadPayload }
  | { id: string; kind: 'bulk'; payload: BulkActionPayload };

const conversationIdOf = (entry: OfflineOutboxEntry) =>
  entry.kind === 'bulk' ? entry.id : entry.payload.conversationId;

export const outboxKey = (entry: OfflineOutboxEntry) => {
  const conversationId = conversationIdOf(entry);
  if (entry.kind === 'assign') {
    return entry.payload.assigneeId !== undefined
      ? `assignee:${conversationId}`
      : `team:${conversationId}`;
  }
  if (entry.kind === 'pin' || entry.kind === 'unpin') return `pin:${conversationId}`;
  if (entry.kind === 'mute' || entry.kind === 'unmute') return `mute:${conversationId}`;
  if (entry.kind === 'read' || entry.kind === 'unread') return `seen:${conversationId}`;
  if (entry.kind === 'bulk') return `bulk:${entry.id}`;
  return `${entry.kind}:${conversationId}`;
};

interface OfflineOutboxState {
  entries: OfflineOutboxEntry[];
}

const initialState: OfflineOutboxState = {
  entries: [],
};

const offlineOutboxSlice = createSlice({
  name: 'offlineOutbox',
  initialState,
  reducers: {
    enqueueOutbox: (state, action: PayloadAction<OfflineOutboxEntry>) => {
      const key = outboxKey(action.payload);
      state.entries = state.entries.filter(entry => outboxKey(entry) !== key);
      state.entries.push(action.payload);
    },
    removeOutboxEntry: (state, action: PayloadAction<string>) => {
      state.entries = state.entries.filter(entry => entry.id !== action.payload);
    },
    clearOutbox: state => {
      state.entries = [];
    },
  },
});

export const selectOutboxEntries = (state: RootState) => state.offlineOutbox.entries;

export const { enqueueOutbox, removeOutboxEntry, clearOutbox } = offlineOutboxSlice.actions;
export default offlineOutboxSlice.reducer;
