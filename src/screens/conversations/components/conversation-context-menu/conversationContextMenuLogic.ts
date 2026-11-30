import type { ConversationStatus } from '@/types/common/ConversationStatus';

export type ConversationContextMenuKey =
  | 'mark_unread'
  | 'mark_read'
  | 'pin'
  | 'unpin'
  | 'resolved'
  | 'reopen'
  | 'pending'
  | 'snooze'
  | 'priority'
  | 'label'
  | 'assign'
  | 'team'
  | 'delete';

export type ConversationContextMenuItem = {
  key: ConversationContextMenuKey;
  destructive?: boolean;
  hasSubmenu?: boolean;
};

const showStatusOption = (status: ConversationStatus, option: ConversationStatus) =>
  status !== option;

export const conversationContextMenuItems = ({
  unreadCount,
  pinned,
  status,
  isAdmin,
}: {
  unreadCount: number;
  pinned?: boolean;
  status: ConversationStatus;
  isAdmin: boolean;
}): ConversationContextMenuItem[] => {
  const items: ConversationContextMenuItem[] = [];

  items.push(unreadCount > 0 ? { key: 'mark_read' } : { key: 'mark_unread' });
  items.push(pinned ? { key: 'unpin' } : { key: 'pin' });

  if (showStatusOption(status, 'resolved')) {
    items.push({ key: 'resolved' });
  }
  if (showStatusOption(status, 'open')) {
    items.push({ key: 'reopen' });
  }
  if (showStatusOption(status, 'pending')) {
    items.push({ key: 'pending' });
  }
  if (status === 'open') {
    items.push({ key: 'snooze' });
  }

  items.push({ key: 'priority', hasSubmenu: true });
  items.push({ key: 'label', hasSubmenu: true });
  items.push({ key: 'assign', hasSubmenu: true });
  items.push({ key: 'team', hasSubmenu: true });

  if (isAdmin) {
    items.push({ key: 'delete', destructive: true });
  }

  return items;
};

export const contextMenuSectionBreakAfter: Record<ConversationContextMenuKey, boolean> = {
  mark_unread: true,
  mark_read: true,
  pin: true,
  unpin: true,
  resolved: false,
  reopen: false,
  pending: false,
  snooze: true,
  priority: false,
  label: false,
  assign: false,
  team: true,
  delete: false,
};

const CONTEXT_MENU_LABEL_KEYS: Record<ConversationContextMenuKey, string> = {
  mark_unread: 'CONVERSATION.CARD_CONTEXT_MENU.MARK_AS_UNREAD',
  mark_read: 'CONVERSATION.CARD_CONTEXT_MENU.MARK_AS_READ',
  pin: 'CONVERSATION.CARD_CONTEXT_MENU.PIN',
  unpin: 'CONVERSATION.CARD_CONTEXT_MENU.UNPIN',
  resolved: 'CONVERSATION.CARD_CONTEXT_MENU.RESOLVED',
  reopen: 'CONVERSATION.CARD_CONTEXT_MENU.REOPEN',
  pending: 'CONVERSATION.CARD_CONTEXT_MENU.PENDING',
  snooze: 'CONVERSATION.CARD_CONTEXT_MENU.SNOOZE.TITLE',
  priority: 'CONVERSATION.PRIORITY.TITLE',
  label: 'CONVERSATION.CARD_CONTEXT_MENU.ASSIGN_LABEL',
  assign: 'CONVERSATION.CARD_CONTEXT_MENU.ASSIGN_AGENT',
  team: 'CONVERSATION.CARD_CONTEXT_MENU.ASSIGN_TEAM',
  delete: 'CONVERSATION.CARD_CONTEXT_MENU.DELETE',
};

export const contextMenuI18nKey = (key: ConversationContextMenuKey): string =>
  CONTEXT_MENU_LABEL_KEYS[key];