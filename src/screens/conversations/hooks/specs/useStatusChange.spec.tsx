import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Conversation } from '@/types';

import { useStatusChange } from '../useStatusChange';

const mockUnwrap = jest.fn();
const mockToggle = jest.fn();
const mockOpenForm = jest.fn();
const mockFailure = jest.fn();
let mockMissing = false;

jest.mock('@/hooks', () => ({ useAppDispatch: () => () => ({ unwrap: mockUnwrap }) }));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/store/conversation/conversationActions', () => ({
  conversationActions: { toggleConversationStatus: (payload: unknown) => mockToggle(payload) },
}));
jest.mock('@/screens/resolve-attributes/useRequiredAttributes', () => ({
  useRequiredAttributes: () => ({
    hasMissingAttributes: () => mockMissing,
    openResolveForm: mockOpenForm,
  }),
}));
jest.mock('@/utils/requestError', () => ({
  showRequestFailure: (...args: unknown[]) => mockFailure(...args),
}));
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));

const conversation = { id: 7, status: 'open' } as Conversation;
let changeStatus: ReturnType<typeof useStatusChange>;

const Probe = () => {
  changeStatus = useStatusChange();
  return null;
};

describe('useStatusChange', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMissing = false;
    mockUnwrap.mockResolvedValue(undefined);
    act(() => {
      TestRenderer.create(<Probe />);
    });
  });

  it('resolves the conversation', async () => {
    await expect(changeStatus(conversation, 'resolved')).resolves.toBe('changed');
    expect(mockToggle).toHaveBeenCalledWith({
      conversationId: 7,
      payload: { status: 'resolved', snoozed_until: null },
    });
  });

  it('opens the form instead of resolving when attributes are missing', async () => {
    mockMissing = true;
    await expect(changeStatus(conversation, 'resolved')).resolves.toBe('needs-attributes');
    expect(mockOpenForm).toHaveBeenCalledWith({ conversationId: 7 });
    expect(mockToggle).not.toHaveBeenCalled();
  });

  it('reports a failure', async () => {
    mockUnwrap.mockRejectedValue(new Error('500'));
    await expect(changeStatus(conversation, 'open')).resolves.toBe('failed');
    expect(mockFailure).toHaveBeenCalled();
  });
});
