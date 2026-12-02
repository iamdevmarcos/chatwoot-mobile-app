import { createAsyncThunk } from '@reduxjs/toolkit';
import { ConversationService } from './conversationService';
import type {
  ConversationResponse,
  ConversationPayload,
  ApiErrorResponse,
  MessagesPayload,
  MessagesResponse,
  ConversationListResponse,
  ToggleConversationStatusPayload,
  BulkActionPayload,
  AssigneePayload,
  AssignTeamPayload,
  AssignTeamAPIResponse,
  AssigneeAPIResponse,
  MarkMessagesUnreadPayload,
  MarkMessageReadPayload,
  MarkMessageReadOrUnreadResponse,
  MuteOrUnmuteConversationPayload,
  SendEmailTranscriptPayload,
  DeleteConversationPayload,
  ConversationLabelPayload,
  DeleteMessagePayload,
  DeleteMessageAPIResponse,
  TypingPayload,
  ToggleConversationStatusResponse,
  SendMessageAPIResponse,
  SendMessagePayload,
  TogglePriorityPayload,
  TranslateMessagePayload,
  TranslateMessageAPIResponse,
  PendingMessage,
  UpdateCustomAttributesPayload,
  UpdateCustomAttributesResponse,
  PinConversationPayload,
  PinConversationResponse,
} from './conversationTypes';
import { AxiosError } from 'axios';
import { MESSAGE_STATUS } from '@/constants';
import type { Message } from '@/types';
import {
  buildCreatePayload,
  createPendingMessage,
  hasMessageFailedWithExternalError,
} from '@/utils/messageUtils';
import { transformMessage } from '@/utils/camelCaseKeys';
import { Platform } from 'react-native';
import { isTransportError } from '@/utils/sentryUtils';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import type { RootState } from '@/store';
import {
  unixNow,
  pinnedIdsAfter,
  resolveAgent,
  resolveTeam,
} from '@/store/offline/conversationPatch';
import { getIsOnline } from '@/store/offline/networkReachability';
import { offlineAction, runWhenOnline } from '@/store/offline/runWhenOnline';

const getSendMessageContentType = (file?: SendMessagePayload['file']) => {
  if (!file) return 'application/json';
  return Platform.OS === 'ios' ? file.type : 'multipart/form-data';
};

const sendHeaders = (pendingMessage: PendingMessage) => {
  if (pendingMessage.fileSignedId) return {};
  return { 'Content-Type': getSendMessageContentType(pendingMessage.file) };
};

const deliverPendingMessage = async (pendingMessage: PendingMessage) => {
  if (pendingMessage.file && !pendingMessage.fileSignedId) {
    pendingMessage.fileSignedId = await ConversationService.uploadAttachment(
      pendingMessage.conversationId,
      pendingMessage.file,
    );
  }
  return ConversationService.sendMessage(
    pendingMessage.conversationId,
    buildCreatePayload(pendingMessage),
    { headers: sendHeaders(pendingMessage) },
  );
};

const scheduleMessage = (
  dispatch: (action: { type: string; payload: PendingMessage }) => void,
  pendingMessage: PendingMessage,
) => {
  dispatch({
    type: 'conversation/addOrUpdateMessage',
    payload: {
      ...pendingMessage,
      status: MESSAGE_STATUS.SCHEDULED,
    },
  });
  showToast({ message: i18n.t('CONVERSATION.MESSAGE_SCHEDULED') });
};

export const conversationActions = {
  fetchConversations: createAsyncThunk<ConversationListResponse, ConversationPayload>(
    'conversations/fetchConversations',
    async (payload, { rejectWithValue }) => {
      try {
        return await ConversationService.getConversations(payload);
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  fetchConversation: createAsyncThunk<ConversationResponse, number>(
    'conversations/fetchConversation',
    async (conversationId, { rejectWithValue }) => {
      try {
        return await ConversationService.fetchConversation(conversationId);
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  fetchPreviousMessages: createAsyncThunk<MessagesResponse, MessagesPayload>(
    'conversations/fetchPreviousMessages',
    async (payload, { rejectWithValue }) => {
      try {
        return await ConversationService.fetchPreviousMessages(payload);
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  sendMessage: createAsyncThunk<SendMessageAPIResponse | { queued: true }, SendMessagePayload>(
    'conversations/sendMessage',
    async (sendMessagePayload, { dispatch, rejectWithValue }) => {
      const pendingMessage = createPendingMessage(sendMessagePayload);
      if (!getIsOnline()) {
        scheduleMessage(dispatch, pendingMessage);
        return { queued: true };
      }

      try {
        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...pendingMessage,
            status: MESSAGE_STATUS.PROGRESS,
          },
        });
        const response = await deliverPendingMessage(pendingMessage);

        const camelCaseMessage = transformMessage(response);

        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...camelCaseMessage,
            status: MESSAGE_STATUS.SENT,
          },
        });
        return response;
      } catch (error) {
        if (isTransportError(error)) {
          scheduleMessage(dispatch, pendingMessage);
          return { queued: true };
        }
        const { response } = error as AxiosError<ApiErrorResponse>;
        const errorMessage = response?.data?.errors?.[0];
        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...pendingMessage,
            meta: {
              error: errorMessage,
            },
            status: MESSAGE_STATUS.FAILED,
          },
        });
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  retryMessage: createAsyncThunk<SendMessageAPIResponse | { queued: true }, Message>(
    'conversations/retryMessage',
    async (failedMessage, { dispatch, rejectWithValue }) => {
      const { conversationId, id } = failedMessage;

      try {
        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...failedMessage,
            status: MESSAGE_STATUS.PROGRESS,
          },
        });

        // A message that reached the server and failed to deliver is retried through the retry
        // endpoint. One that never left the app is created again from the stored pending message.
        let response: SendMessageAPIResponse;
        if (hasMessageFailedWithExternalError(failedMessage)) {
          response = await ConversationService.retryMessage({ conversationId, messageId: id });
        } else {
          response = await deliverPendingMessage(failedMessage as unknown as PendingMessage);
        }

        const camelCaseMessage = transformMessage(response);

        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...camelCaseMessage,
            status: MESSAGE_STATUS.SENT,
          },
        });
        return response;
      } catch (error) {
        const wasScheduled = failedMessage.status === MESSAGE_STATUS.SCHEDULED;
        const { response } = error as AxiosError<ApiErrorResponse>;
        const offline = isTransportError(error);
        const errorMessage = response?.data?.errors?.[0];
        dispatch({
          type: 'conversation/addOrUpdateMessage',
          payload: {
            ...failedMessage,
            meta: {
              error: errorMessage,
            },
            status: offline ? MESSAGE_STATUS.SCHEDULED : MESSAGE_STATUS.FAILED,
          },
        });
        if (offline && !wasScheduled) {
          showToast({ message: i18n.t('CONVERSATION.MESSAGE_SCHEDULED') });
        }
        if (!response) {
          if (offline) return { queued: true as const };
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  toggleConversationStatus: createAsyncThunk<
    ToggleConversationStatusResponse,
    ToggleConversationStatusPayload
  >('conversations/toggleConversationStatus', async (payload, { dispatch, rejectWithValue }) => {
    try {
      return await runWhenOnline(
        () => ConversationService.toggleConversationStatus(payload),
        () => {
          dispatch(offlineAction({ kind: 'status', payload }));
          return {
            conversationId: payload.conversationId,
            currentStatus: payload.payload.status,
            snoozedUntil: payload.payload.snoozed_until,
          };
        },
      );
    } catch (error) {
      const { response } = error as AxiosError<ApiErrorResponse>;
      if (!response) {
        throw error;
      }
      return rejectWithValue(response.data);
    }
  }),
  updateCustomAttributes: createAsyncThunk<
    UpdateCustomAttributesResponse,
    UpdateCustomAttributesPayload
  >('conversations/updateCustomAttributes', async (payload, { rejectWithValue }) => {
    try {
      return await ConversationService.updateCustomAttributes(payload);
    } catch (error) {
      const { response } = error as AxiosError<ApiErrorResponse>;
      if (!response) {
        throw error;
      }
      return rejectWithValue(response.data);
    }
  }),
  bulkAction: createAsyncThunk<BulkActionPayload, BulkActionPayload>(
    'conversations/bulkAction',
    async (payload, { dispatch }) => {
      await runWhenOnline(
        () => ConversationService.bulkAction(payload),
        () => {
          dispatch(offlineAction({ kind: 'bulk', payload }));
        },
      );
      return payload;
    },
  ),
  assignConversation: createAsyncThunk<
    AssigneeAPIResponse & {
      assignee: ReturnType<typeof resolveAgent>;
      team: ReturnType<typeof resolveTeam>;
    },
    AssigneePayload
  >(
    'conversations/assignConversation',
    async (payload, { dispatch, getState, rejectWithValue }) => {
      const localPatch = () => {
        const state = getState() as RootState;
        return {
          assignee: 'assigneeId' in payload ? resolveAgent(state, payload.assigneeId) : null,
          team: 'teamId' in payload ? resolveTeam(state, payload.teamId) : null,
        };
      };
      try {
        return await runWhenOnline(
          async () => {
            const response = await ConversationService.assignConversation(payload);
            return { ...response, ...localPatch() };
          },
          () => {
            dispatch(offlineAction({ kind: 'assign', payload }));
            return {
              data: {
                payload: localPatch().assignee ?? ({} as AssigneeAPIResponse['data']['payload']),
              },
              ...localPatch(),
            };
          },
        );
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  assignTeam: createAsyncThunk<AssignTeamAPIResponse, AssignTeamPayload>(
    'conversations/assignTeam',
    async (payload, { rejectWithValue }) => {
      try {
        return await ConversationService.assignTeam(payload);
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  markMessagesUnread: createAsyncThunk<
    MarkMessageReadOrUnreadResponse,
    MarkMessagesUnreadPayload,
    { rejectValue: ApiErrorResponse }
  >(
    'conversations/markMessagesUnread',
    async (payload, { dispatch, getState, rejectWithValue }) => {
      try {
        return await runWhenOnline(
          () => ConversationService.markMessagesUnread(payload),
          () => {
            dispatch(offlineAction({ kind: 'unread', payload }));
            const conversation = (getState() as RootState).conversations.entities[
              payload.conversationId
            ];
            return {
              conversationId: payload.conversationId,
              unreadCount: Math.max(conversation?.unreadCount ?? 0, 1),
              agentLastSeenAt: conversation?.agentLastSeenAt ?? 0,
            };
          },
        );
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  markMessageRead: createAsyncThunk<
    MarkMessageReadOrUnreadResponse,
    MarkMessageReadPayload,
    { rejectValue: ApiErrorResponse }
  >('conversations/markMessageRead', async (payload, { dispatch, rejectWithValue }) => {
    try {
      return await runWhenOnline(
        () => ConversationService.markMessageRead(payload),
        () => {
          dispatch(offlineAction({ kind: 'read', payload }));
          return {
            conversationId: payload.conversationId,
            unreadCount: 0,
            agentLastSeenAt: unixNow(),
          };
        },
      );
    } catch (error) {
      const { response } = error as AxiosError<ApiErrorResponse>;
      if (!response) {
        throw error;
      }
      return rejectWithValue(response.data);
    }
  }),
  muteConversation: createAsyncThunk<
    {
      conversationId: number;
    },
    MuteOrUnmuteConversationPayload
  >('conversations/muteConversation', async (payload, { dispatch }) => {
    return runWhenOnline(
      async () => {
        await ConversationService.muteConversation(payload);
        return { conversationId: payload.conversationId };
      },
      () => {
        dispatch(offlineAction({ kind: 'mute', payload }));
        return { conversationId: payload.conversationId };
      },
    );
  }),
  unmuteConversation: createAsyncThunk<
    {
      conversationId: number;
    },
    MuteOrUnmuteConversationPayload
  >('conversations/unmuteConversation', async (payload, { dispatch }) => {
    return runWhenOnline(
      async () => {
        await ConversationService.unmuteConversation(payload);
        return { conversationId: payload.conversationId };
      },
      () => {
        dispatch(offlineAction({ kind: 'unmute', payload }));
        return { conversationId: payload.conversationId };
      },
    );
  }),
  addOrUpdateConversationLabels: createAsyncThunk<
    ConversationLabelPayload,
    ConversationLabelPayload
  >('conversations/addOrUpdateConversationLabels', async (payload, { dispatch }) => {
    await runWhenOnline(
      () => ConversationService.addOrUpdateConversationLabels(payload),
      () => {
        dispatch(offlineAction({ kind: 'labels', payload }));
      },
    );
    return payload;
  }),
  deleteMessage: createAsyncThunk<DeleteMessageAPIResponse, DeleteMessagePayload>(
    'conversations/deleteMessage',
    async (payload, { rejectWithValue }) => {
      return await ConversationService.deleteMessage(payload);
    },
  ),
  toggleTyping: createAsyncThunk<void, TypingPayload>(
    'conversations/toggleTyping',
    async (payload, { rejectWithValue }) => {
      return await ConversationService.toggleTyping(payload);
    },
  ),
  togglePriority: createAsyncThunk<TogglePriorityPayload, TogglePriorityPayload>(
    'conversations/togglePriority',
    async (payload, { dispatch }) => {
      await runWhenOnline(
        () => ConversationService.togglePriority(payload),
        () => {
          dispatch(offlineAction({ kind: 'priority', payload }));
        },
      );
      return payload;
    },
  ),
  sendEmailTranscript: createAsyncThunk<void, SendEmailTranscriptPayload>(
    'conversations/sendEmailTranscript',
    async (payload, { rejectWithValue }) => {
      try {
        await ConversationService.sendEmailTranscript(payload);
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  deleteConversation: createAsyncThunk<{ conversationId: number }, DeleteConversationPayload>(
    'conversations/deleteConversation',
    async (payload, { rejectWithValue }) => {
      try {
        await ConversationService.deleteConversation(payload);
        return { conversationId: payload.conversationId };
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  pinConversation: createAsyncThunk<PinConversationResponse, PinConversationPayload>(
    'conversations/pinConversation',
    async (payload, { dispatch, getState, rejectWithValue }) => {
      try {
        return await runWhenOnline(
          () => ConversationService.pinConversation(payload),
          () => {
            dispatch(offlineAction({ kind: 'pin', payload }));
            return {
              conversationId: payload.conversationId,
              pinnedConversationIds: pinnedIdsAfter(
                getState() as RootState,
                payload.conversationId,
                true,
              ),
            };
          },
        );
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse & { error?: string }>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  unpinConversation: createAsyncThunk<PinConversationResponse, PinConversationPayload>(
    'conversations/unpinConversation',
    async (payload, { dispatch, getState, rejectWithValue }) => {
      try {
        return await runWhenOnline(
          () => ConversationService.unpinConversation(payload),
          () => {
            dispatch(offlineAction({ kind: 'unpin', payload }));
            return {
              conversationId: payload.conversationId,
              pinnedConversationIds: pinnedIdsAfter(
                getState() as RootState,
                payload.conversationId,
                false,
              ),
            };
          },
        );
      } catch (error) {
        const { response } = error as AxiosError<ApiErrorResponse>;
        if (!response) {
          throw error;
        }
        return rejectWithValue(response.data);
      }
    },
  ),
  translateMessage: createAsyncThunk<
    TranslateMessageAPIResponse & {
      conversationId: number;
      messageId: number;
      targetLanguage: string;
    },
    TranslateMessagePayload
  >('conversations/translateMessage', async (payload, { rejectWithValue }) => {
    try {
      const response = await ConversationService.translateMessage(payload);
      return {
        ...response,
        conversationId: payload.conversationId,
        messageId: payload.messageId,
        targetLanguage: payload.targetLanguage,
      };
    } catch (error) {
      const { response } = error as AxiosError<ApiErrorResponse>;
      if (!response) {
        throw error;
      }
      return rejectWithValue(response.data);
    }
  }),
};
