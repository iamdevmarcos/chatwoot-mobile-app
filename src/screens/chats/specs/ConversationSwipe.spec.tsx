import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { Conversation } from '@/types';

import { ConversationSwipe } from '../ConversationSwipe';

const mockChangeStatus = jest.fn();
const mockUnwrap = jest.fn();
const mockFailure = jest.fn();
const mockRow = { close: jest.fn(), reset: jest.fn() };

jest.mock('react-native-gesture-handler/ReanimatedSwipeable', () => {
  const { useImperativeHandle } = jest.requireActual<typeof React>('react');
  return {
    __esModule: true,
    SwipeDirection: { LEFT: 'left', RIGHT: 'right' },
    default: function Swipeable({
      ref,
      children,
    }: {
      ref: React.Ref<unknown>;
      children: React.ReactNode;
    }) {
      useImperativeHandle(ref, () => mockRow);
      return children;
    },
  };
});
jest.mock('react-native-reanimated', () => ({ __esModule: true, default: { View: 'View' } }));
jest.mock('react-native-worklets', () => ({ scheduleOnRN: jest.fn() }));
jest.mock('@/hooks', () => ({
  useAppDispatch: () => (action: unknown) => ({ unwrap: () => mockUnwrap(action) }),
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/theme', () => ({ tailwind: { style: () => ({}) } }));
jest.mock('@/utils', () => ({ useHaptic: () => undefined }));
jest.mock('@/components-next/common', () => ({ Icon: 'Icon' }));
jest.mock('@/svg-icons', () => ({ MarkAsRead: 'Icon', MarkAsUnRead: 'Icon' }));
jest.mock('@/screens/crm/components/crmIcons', () => ({ CheckIcon: 'Icon', ChatIcon: 'Icon' }));
jest.mock('@/screens/conversations/hooks/useStatusChange', () => ({
  useStatusChange: () => mockChangeStatus,
}));
jest.mock('@/store/conversation/conversationActions', () => ({
  conversationActions: {
    markMessageRead: ({ force }: { force?: boolean }) => (force ? 'read' : 'skipped'),
    markMessagesUnread: () => 'unread',
  },
}));
jest.mock('@/utils/requestError', () => ({
  showRequestFailure: (...args: unknown[]) => mockFailure(...args),
}));

const swipe = async (direction: 'left' | 'right', fields: Partial<Conversation> = {}) => {
  const conversation = { id: 7, status: 'open', unreadCount: 0, ...fields } as Conversation;
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<ConversationSwipe conversation={conversation} />);
  });
  const row = tree.root.findByProps({ testID: 'conversation-swipe-7' });
  await act(async () => row.props.onSwipeableWillOpen(direction));
  return conversation;
};

describe('ConversationSwipe', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUnwrap.mockResolvedValue(undefined);
    mockChangeStatus.mockResolvedValue('changed');
  });

  it('marks as unread to the right, and as read when it is already unread', async () => {
    await swipe('right');
    expect(mockUnwrap).toHaveBeenLastCalledWith('unread');
    await swipe('right', { unreadCount: 2 });
    expect(mockUnwrap).toHaveBeenLastCalledWith('read');
    expect(mockChangeStatus).not.toHaveBeenCalled();
  });

  it('resolves to the left, and reopens a resolved conversation', async () => {
    const open = await swipe('left');
    expect(mockChangeStatus).toHaveBeenLastCalledWith(open, 'resolved');
    const resolved = await swipe('left', { status: 'resolved' });
    expect(mockChangeStatus).toHaveBeenLastCalledWith(resolved, 'open');
  });

  it('closes the row and warns when the change fails', async () => {
    mockUnwrap.mockRejectedValue(new Error('500'));
    await swipe('right');
    expect(mockRow.close).toHaveBeenCalled();
    expect(mockFailure).toHaveBeenCalled();
    mockRow.close.mockClear();
    mockChangeStatus.mockResolvedValue('failed');
    await swipe('left');
    expect(mockRow.close).toHaveBeenCalled();
  });
});
