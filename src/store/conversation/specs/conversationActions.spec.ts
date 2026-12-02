import { conversationActions } from '../conversationActions';
import { ConversationService } from '../conversationService';
import { MESSAGE_STATUS } from '@/constants';
import type { Message } from '@/types';
import axios from 'axios';
import { getIsOnline } from '@/store/offline/networkReachability';
import { showToast } from '@/utils/toastUtils';

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/store/offline/networkReachability', () => ({
  getIsOnline: jest.fn(() => true),
}));

jest.mock('../conversationService', () => ({
  ConversationService: {
    retryMessage: jest.fn(),
    sendMessage: jest.fn(),
    uploadAttachment: jest.fn(),
    toggleConversationStatus: jest.fn(),
  },
}));

const runThunk = async (message: Message) => {
  const dispatch = jest.fn();
  const thunk = conversationActions.retryMessage(message);
  await thunk(dispatch, () => ({}), undefined);
  return dispatch;
};

const addOrUpdateMessagePayloads = (dispatch: jest.Mock) =>
  dispatch.mock.calls
    .map(([action]) => action)
    .filter(action => action?.type === 'conversation/addOrUpdateMessage')
    .map(action => action.payload);

const failedMessage = (overrides: Partial<Message> = {}): Message =>
  ({
    id: 12,
    conversationId: 1,
    content: 'Hello',
    attachments: [],
    private: false,
    echoId: 'abcd1234',
    message: 'Hello',
    status: MESSAGE_STATUS.FAILED,
    contentAttributes: null,
    ...overrides,
  }) as unknown as Message;

describe('conversationActions.retryMessage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uses the retry endpoint when the message failed with an external error', async () => {
    // The retry endpoint renders the same message partial as create, so the response carries the
    // id and conversation_id needed to move the message out of the progress state
    (ConversationService.retryMessage as jest.Mock).mockResolvedValueOnce({
      id: 12,
      conversation_id: 1,
      content: 'Hello',
      content_attributes: {},
    });

    const message = failedMessage({
      contentAttributes: { externalError: 'Recipient unreachable' },
    } as Partial<Message>);
    const dispatch = await runThunk(message);

    expect(ConversationService.retryMessage).toHaveBeenCalledWith({
      conversationId: 1,
      messageId: 12,
    });
    expect(ConversationService.sendMessage).not.toHaveBeenCalled();

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    // Without a conversationId and id the reducer cannot place the message and the bubble would be
    // left stuck showing as sending
    expect(payloads[1]).toEqual(
      expect.objectContaining({
        id: 12,
        conversationId: 1,
        status: MESSAGE_STATUS.SENT,
      }),
    );
  });

  it('creates the message again when it never reached the server', async () => {
    (ConversationService.sendMessage as jest.Mock).mockResolvedValueOnce({
      id: 13,
      conversation_id: 1,
      content: 'Hello',
      echo_id: 'abcd1234',
    });

    const dispatch = await runThunk(failedMessage());

    expect(ConversationService.retryMessage).not.toHaveBeenCalled();
    expect(ConversationService.sendMessage).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ content: 'Hello', echo_id: 'abcd1234' }),
      { headers: { 'Content-Type': 'application/json' } },
    );

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    expect(payloads[1].status).toBe(MESSAGE_STATUS.SENT);
  });

  it('puts the message back into a failed state when the retry fails', async () => {
    (ConversationService.sendMessage as jest.Mock).mockRejectedValueOnce({
      response: { data: { errors: ['Network unreachable'] } },
    });

    const dispatch = await runThunk(failedMessage());

    const payloads = addOrUpdateMessagePayloads(dispatch);
    expect(payloads[0].status).toBe(MESSAGE_STATUS.PROGRESS);
    expect(payloads[1]).toEqual(
      expect.objectContaining({
        status: MESSAGE_STATUS.FAILED,
        meta: { error: 'Network unreachable' },
      }),
    );
  });

  it('schedules the message when the retry never reaches the server', async () => {
    (ConversationService.sendMessage as jest.Mock).mockRejectedValueOnce(
      new axios.AxiosError('offline'),
    );

    const dispatch = await runThunk(failedMessage());
    const payloads = addOrUpdateMessagePayloads(dispatch);

    expect(payloads[1].status).toBe(MESSAGE_STATUS.SCHEDULED);
    expect(showToast).toHaveBeenCalledWith({ message: 'CONVERSATION.MESSAGE_SCHEDULED' });
  });

  it('uploads the file before creating the message', async () => {
    (ConversationService.uploadAttachment as jest.Mock).mockResolvedValueOnce('signed-id');
    (ConversationService.sendMessage as jest.Mock).mockResolvedValueOnce({
      id: 20,
      conversation_id: 1,
      content: '',
    });
    const appended: unknown[][] = [];
    const append = jest.spyOn(FormData.prototype, 'append').mockImplementation((...args) => {
      appended.push(args);
    });
    const dispatch = jest.fn();
    const thunk = conversationActions.sendMessage({
      conversationId: 9,
      message: '',
      private: false,
      sender: { id: 7 },
      file: { uri: 'file:///photo.jpg', type: 'image/jpeg', fileName: 'photo.jpg' },
    });

    await thunk(dispatch, () => ({}), undefined);

    expect(ConversationService.uploadAttachment).toHaveBeenCalledWith(
      9,
      expect.objectContaining({ fileName: 'photo.jpg' }),
    );
    expect(ConversationService.sendMessage).toHaveBeenCalledWith(9, expect.any(FormData), {
      headers: {},
    });
    expect(appended).toContainEqual(['attachments[]', 'signed-id']);
    expect(addOrUpdateMessagePayloads(dispatch)[0].attachments).toEqual([
      expect.objectContaining({
        dataUrl: 'file:///photo.jpg',
        fileType: 'image',
      }),
    ]);
    append.mockRestore();
  });

  it('reuses a finished upload when the message is created again', async () => {
    (ConversationService.sendMessage as jest.Mock).mockResolvedValueOnce({
      id: 21,
      conversation_id: 1,
      content: '',
    });

    await runThunk(
      failedMessage({
        file: { uri: 'file:///photo.jpg', type: 'image/jpeg', fileName: 'photo.jpg' },
        fileSignedId: 'already-uploaded',
      } as Partial<Message>),
    );

    expect(ConversationService.uploadAttachment).not.toHaveBeenCalled();
    expect(ConversationService.sendMessage).toHaveBeenCalledWith(1, expect.any(FormData), {
      headers: {},
    });
  });
});

describe('conversationActions offline send', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getIsOnline as jest.Mock).mockReturnValue(true);
  });

  const send = (online: boolean) => {
    (getIsOnline as jest.Mock).mockReturnValue(online);
    const dispatch = jest.fn();
    const thunk = conversationActions.sendMessage({
      conversationId: 1,
      message: 'Oi',
      private: false,
      sender: { id: 7 },
    });
    return thunk(dispatch, () => ({}), undefined).then(action => ({ dispatch, action }));
  };

  it('keeps the message scheduled and skips the request while offline', async () => {
    const { dispatch, action } = await send(false);

    expect(ConversationService.sendMessage).not.toHaveBeenCalled();
    expect(action.payload).toEqual({ queued: true });
    expect(addOrUpdateMessagePayloads(dispatch)[0]).toEqual(
      expect.objectContaining({
        content: 'Oi',
        status: MESSAGE_STATUS.SCHEDULED,
      }),
    );
    expect(showToast).toHaveBeenCalledWith({ message: 'CONVERSATION.MESSAGE_SCHEDULED' });
  });

  it('schedules the message when the send fails before a response', async () => {
    (ConversationService.sendMessage as jest.Mock).mockRejectedValueOnce(
      new axios.AxiosError('offline'),
    );

    const { dispatch, action } = await send(true);

    expect(action.payload).toEqual({ queued: true });
    expect(addOrUpdateMessagePayloads(dispatch)[1].status).toBe(MESSAGE_STATUS.SCHEDULED);
  });

  it('marks a server rejection as failed', async () => {
    (ConversationService.sendMessage as jest.Mock).mockRejectedValueOnce({
      response: { data: { errors: ['nope'] } },
      isAxiosError: true,
    });

    const { dispatch } = await send(true);

    expect(addOrUpdateMessagePayloads(dispatch)[1]).toEqual(
      expect.objectContaining({
        status: MESSAGE_STATUS.FAILED,
        meta: { error: 'nope' },
      }),
    );
  });

  it('queues a status change and applies it locally while offline', async () => {
    (getIsOnline as jest.Mock).mockReturnValue(false);
    const dispatch = jest.fn();
    const thunk = conversationActions.toggleConversationStatus({
      conversationId: 4,
      payload: { status: 'resolved', snoozed_until: null },
    });

    const action = await thunk(dispatch, () => ({}), undefined);

    expect(ConversationService.toggleConversationStatus).not.toHaveBeenCalled();
    expect(action.payload).toEqual({
      conversationId: 4,
      currentStatus: 'resolved',
      snoozedUntil: null,
    });
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'offlineOutbox/enqueueOutbox',
        payload: expect.objectContaining({ kind: 'status' }),
      }),
    );
    expect(showToast).toHaveBeenCalledWith({ message: 'CONVERSATION.ACTION_SCHEDULED' });
  });
});
