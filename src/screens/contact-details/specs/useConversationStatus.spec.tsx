import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Conversation } from '@/types';

import { useConversationStatus } from '../hooks/useConversationStatus';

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

let status: ReturnType<typeof useConversationStatus>;

const Probe = () => {
  status = useConversationStatus({ id: 7, status: 'open' } as Conversation);
  return null;
};

describe('useConversationStatus', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockMissing = false;
    mockUnwrap.mockResolvedValue(undefined);
    act(() => {
      TestRenderer.create(<Probe />);
    });
  });

  it('changes the status', async () => {
    await act(async () => status.select('resolved'));
    expect(mockToggle).toHaveBeenCalledWith({
      conversationId: 7,
      payload: { status: 'resolved', snoozed_until: null },
    });
  });

  it('ignores the current status', async () => {
    await act(async () => status.select('open'));
    expect(mockToggle).not.toHaveBeenCalled();
  });

  it('asks for the required attributes before resolving', async () => {
    mockMissing = true;
    await act(async () => status.select('resolved'));
    expect(mockOpenForm).toHaveBeenCalledWith({ conversationId: 7 });
    expect(mockToggle).not.toHaveBeenCalled();
  });

  it('opens the snooze options and snoozes after a choice', async () => {
    await act(async () => status.select('snoozed'));
    expect(status.snoozeOpen).toBe(true);
    expect(mockToggle).not.toHaveBeenCalled();
    await act(async () => status.snooze('until_tomorrow'));
    expect(status.snoozeOpen).toBe(false);
    expect(mockToggle.mock.calls[0][0].payload).toEqual({
      status: 'snoozed',
      snoozed_until: expect.any(Number),
    });
  });

  it('reports a failed change', async () => {
    mockUnwrap.mockRejectedValue(new Error('offline'));
    await act(async () => status.select('pending'));
    expect(mockFailure).toHaveBeenCalled();
  });
});
