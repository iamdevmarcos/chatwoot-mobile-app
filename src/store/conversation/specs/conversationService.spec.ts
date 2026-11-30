import { ConversationService } from '../conversationService';
import { apiService } from '@/services/APIService';
import { conversation, conversationListResponse } from './conversationMockData';
import { transformConversation, transformConversationListMeta } from '@/utils/camelCaseKeys';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('ConversationService', () => {
  it('should fetch all conversations', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: conversationListResponse,
    });

    const result = await ConversationService.getConversations({
      status: 'open',
      assigneeType: 'all',
      page: 1,
      sortBy: 'latest',
    });
    expect(apiService.get).toHaveBeenCalledWith('conversations', {
      params: {
        inbox_id: null,
        assignee_type: 'all',
        status: 'open',
        page: 1,
        sort_by: 'latest',
      },
    });
    expect(result).toEqual({
      conversations: conversationListResponse.data.payload.map(transformConversation),
      meta: transformConversationListMeta(conversationListResponse.data.meta),
    });
  });

  it('sends inbox, labels and unattended when the list is filtered', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: conversationListResponse,
    });

    await ConversationService.getConversations({
      status: 'open',
      assigneeType: 'me',
      page: 2,
      sortBy: 'latest',
      inboxId: 4,
      labels: ['cliente'],
      conversationType: 'unattended',
    });

    expect(apiService.get).toHaveBeenCalledWith('conversations', {
      params: {
        inbox_id: 4,
        assignee_type: 'me',
        status: 'open',
        page: 2,
        sort_by: 'latest',
        labels: ['cliente'],
        conversation_type: 'unattended',
      },
    });
  });

  it('omits an empty label list so the API does not filter every conversation out', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: conversationListResponse,
    });

    await ConversationService.getConversations({
      status: 'open',
      assigneeType: 'all',
      page: 1,
      sortBy: 'latest',
      labels: [],
    });

    expect(apiService.get).toHaveBeenCalledWith('conversations', {
      params: {
        inbox_id: null,
        assignee_type: 'all',
        status: 'open',
        page: 1,
        sort_by: 'latest',
      },
    });
  });

  it('should fetch conversation', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: conversation,
    });

    const result = await ConversationService.fetchConversation(1);
    expect(result).toEqual({
      conversation: transformConversation(conversation),
    });

    expect(apiService.get).toHaveBeenCalledWith('conversations/1');
  });

  it('should toggle conversation status', async () => {
    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: {
        payload: {
          conversation_id: 1,
          current_status: 'resolved',
          snoozed_until: null,
        },
      },
    });

    const result = await ConversationService.toggleConversationStatus({
      conversationId: 1,
      payload: { status: 'resolved', snoozed_until: null },
    });
    expect(apiService.post).toHaveBeenCalledWith('conversations/1/toggle_status', {
      status: 'resolved',
      snoozed_until: null,
    });

    expect(result).toEqual({
      conversationId: 1,
      currentStatus: 'resolved',
      snoozedUntil: null,
    });
  });

  it('merges new custom attributes into the server copy before saving', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: { custom_attributes: { plan_2b: 'gold', 'order.id': '99', ticket_ref: '' } },
    });
    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: { custom_attributes: { plan_2b: 'gold', 'order.id': '99', ticket_ref: 'TKT-1' } },
    });

    const result = await ConversationService.updateCustomAttributes({
      conversationId: 1,
      customAttributes: { ticket_ref: 'TKT-1' },
    });

    expect(apiService.get).toHaveBeenCalledWith('conversations/1');
    expect(apiService.post).toHaveBeenCalledWith('conversations/1/custom_attributes', {
      custom_attributes: { plan_2b: 'gold', 'order.id': '99', ticket_ref: 'TKT-1' },
    });
    expect(result).toEqual({
      conversationId: 1,
      customAttributes: { plan2B: 'gold', orderId: '99', ticketRef: 'TKT-1' },
    });
  });

  it('should mute conversation', async () => {
    await ConversationService.muteConversation({ conversationId: 1 });

    expect(apiService.post).toHaveBeenCalledWith('conversations/1/mute');
  });

  it('sends an email transcript', async () => {
    await ConversationService.sendEmailTranscript({
      conversationId: 1,
      email: 'pedro@cria.chat',
    });

    expect(apiService.post).toHaveBeenCalledWith('conversations/1/transcript', {
      email: 'pedro@cria.chat',
    });
  });

  it('deletes a conversation', async () => {
    await ConversationService.deleteConversation({ conversationId: 1 });

    expect(apiService.delete).toHaveBeenCalledWith('conversations/1');
  });

  it('pins a conversation', async () => {
    (apiService.post as jest.Mock).mockResolvedValueOnce({
      data: { pinned_conversation_ids: [1, 2] },
    });

    const result = await ConversationService.pinConversation({ conversationId: 1 });

    expect(apiService.post).toHaveBeenCalledWith('conversations/1/pin');
    expect(result).toEqual({ conversationId: 1, pinnedConversationIds: [1, 2] });
  });

  it('unpins a conversation', async () => {
    (apiService.delete as jest.Mock).mockResolvedValueOnce({
      data: { pinned_conversation_ids: [2] },
    });

    const result = await ConversationService.unpinConversation({ conversationId: 1 });

    expect(apiService.delete).toHaveBeenCalledWith('conversations/1/unpin');
    expect(result).toEqual({ conversationId: 1, pinnedConversationIds: [2] });
  });

  it('should retry a message', async () => {
    (apiService.post as jest.Mock).mockResolvedValueOnce({ data: { id: 12 } });

    const result = await ConversationService.retryMessage({ conversationId: 1, messageId: 12 });

    expect(apiService.post).toHaveBeenCalledWith('conversations/1/messages/12/retry');
    expect(result).toEqual({ id: 12 });
  });
});
