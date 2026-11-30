import {
  conversationContextMenuItems,
  contextMenuSectionBreakAfter,
} from '../conversationContextMenuLogic';

describe('conversationContextMenuItems', () => {
  it('shows mark unread when there is no unread count', () => {
    const items = conversationContextMenuItems({
      unreadCount: 0,
      status: 'open',
      isAdmin: false,
    });
    expect(items[0].key).toBe('mark_unread');
  });

  it('shows mark read when the conversation has unread messages', () => {
    const items = conversationContextMenuItems({
      unreadCount: 2,
      status: 'open',
      isAdmin: false,
    });
    expect(items[0].key).toBe('mark_read');
  });

  it('shows unpin when the conversation is pinned', () => {
    const items = conversationContextMenuItems({
      unreadCount: 0,
      pinned: true,
      status: 'open',
      isAdmin: false,
    });
    expect(items.find(item => item.key === 'unpin')).toBeDefined();
  });

  it('hides resolved when the conversation is already resolved', () => {
    const items = conversationContextMenuItems({
      unreadCount: 0,
      status: 'resolved',
      isAdmin: false,
    });
    expect(items.some(item => item.key === 'resolved')).toBe(false);
    expect(items.some(item => item.key === 'reopen')).toBe(true);
  });

  it('shows snooze only for open conversations', () => {
    expect(
      conversationContextMenuItems({ unreadCount: 0, status: 'open', isAdmin: false }).some(
        item => item.key === 'snooze',
      ),
    ).toBe(true);
    expect(
      conversationContextMenuItems({ unreadCount: 0, status: 'pending', isAdmin: false }).some(
        item => item.key === 'snooze',
      ),
    ).toBe(false);
  });

  it('includes delete for administrators only', () => {
    const agentItems = conversationContextMenuItems({
      unreadCount: 0,
      status: 'open',
      isAdmin: false,
    });
    const adminItems = conversationContextMenuItems({
      unreadCount: 0,
      status: 'open',
      isAdmin: true,
    });
    expect(agentItems.some(item => item.key === 'delete')).toBe(false);
    expect(adminItems.some(item => item.key === 'delete')).toBe(true);
  });
});

describe('contextMenuSectionBreakAfter', () => {
  it('marks pin and snooze groups as section breaks', () => {
    expect(contextMenuSectionBreakAfter.pin).toBe(true);
    expect(contextMenuSectionBreakAfter.snooze).toBe(true);
    expect(contextMenuSectionBreakAfter.team).toBe(true);
  });
});