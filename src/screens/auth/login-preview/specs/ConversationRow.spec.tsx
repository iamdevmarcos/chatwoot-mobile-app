import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import { MOCK_CONVERSATIONS } from '../mockConversations';
import { mockToChatsRow } from '../mockToChatsRow';
import { ConversationRow } from '../ConversationRow';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ dispatch: jest.fn(), navigate: jest.fn() }),
  StackActions: { push: jest.fn() },
}));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/theme', () => ({ tailwind: { style: () => ({}) } }));
jest.mock('@/screens/chats/chatsPalette', () => ({ useChatsPalette: () => ({}) }));
jest.mock('@/screens/chats/ListMessagePreview', () => ({ ListMessagePreview: 'Preview' }));
jest.mock('@/components-next/list-components', () => ({ ChannelIndicator: 'Icon' }));
jest.mock('@/components-next/list-components/PriorityIndicator', () => ({
  PriorityIndicator: 'Icon',
}));
jest.mock('@/components-next/common', () => ({ Icon: 'Icon' }));
jest.mock('@/svg-icons', () => ({ PinIcon: 'Icon' }));
jest.mock('@/svg-icons/list-icons/User', () => ({ UserIcon: 'Icon' }));
jest.mock('@/screens/crm/components/crmIcons', () => ({ CheckIcon: 'Icon' }));

const row = (fields: { unread?: boolean; resolved?: boolean; unreadCount?: number }) => {
  const conversation = {
    ...mockToChatsRow(MOCK_CONVERSATIONS[0]!),
    unread: false,
    unreadCount: 0,
    ...fields,
  };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<ConversationRow conversation={conversation} />);
  });
  const shows = (testID: string) => tree.root.findAllByProps({ testID }).length > 0;
  return {
    dot: shows('conversation-unread-dot'),
    check: shows('conversation-resolved'),
    label: tree.root.findAllByProps({ testID: 'conversation-row' })[0]!.props.accessibilityLabel,
  };
};

describe('ConversationRow', () => {
  it('shows a dot when unread without a count, and a check when resolved', () => {
    const { dot, check, label } = row({ unread: true, resolved: true });
    expect({ dot, check }).toEqual({ dot: true, check: true });
    expect(label).toContain('CONVERSATION.SWIPE.UNREAD, CONVERSATION.RESOLVED_INDICATOR');
  });

  it('keeps a read, open conversation plain, and counts instead of the dot', () => {
    expect(row({})).toMatchObject({ dot: false, check: false });
    expect(row({ unread: true, unreadCount: 3 })).toMatchObject({ dot: false, check: false });
  });
});
