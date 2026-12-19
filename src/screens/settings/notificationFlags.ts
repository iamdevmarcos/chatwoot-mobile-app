import type {
  NotificationInboxPreferenceChange,
  NotificationPreferenceAccount,
} from '@/store/settings/settingsTypes';
import { isConnectivityError } from '@/utils/requestError';

export const SETTINGS_PUSH_FLAGS = {
  newConversation: 'push_conversation_creation',
  assignedToMe: 'push_conversation_assignment',
  assignedMessage: 'push_assigned_conversation_new_message',
  participatingMessage: 'push_participating_conversation_new_message',
  mentions: 'push_conversation_mention',
} as const;

const NOTIFICATION_PERMISSION_BLOCKED = 'blocked';
const NOTIFICATION_PERMISSION_DENIED = 'denied';

export type AccountPushSummary = 'off' | 'on' | 'partial';

export type SavedAccountPush = {
  push_enabled: boolean;
  selected_push_flags: string[];
  all_push_flags: string[];
};

export function toggleFlag(flags: string[], flag: string): string[] {
  if (flags.includes(flag)) {
    return flags.filter(item => item !== flag);
  }
  return [...flags, flag];
}

export function opensAccountDirectly(accountCount: number): boolean {
  return accountCount === 1;
}

export function systemNotificationsNeedSettings(status: string): boolean {
  return status === NOTIFICATION_PERMISSION_BLOCKED || status === NOTIFICATION_PERMISSION_DENIED;
}

export function accountPushSummary(input: {
  pushEnabled: boolean;
  mutedInboxCount: number;
}): AccountPushSummary {
  if (!input.pushEnabled) {
    return 'off';
  }
  if (input.mutedInboxCount > 0) {
    return 'partial';
  }
  return 'on';
}

export function setInboxPreference(
  accounts: NotificationPreferenceAccount[],
  accountId: number,
  inboxId: number,
  change: NotificationInboxPreferenceChange,
): NotificationPreferenceAccount[] {
  return accounts.map(account => {
    if (account.id !== accountId) {
      return account;
    }
    return {
      ...account,
      inboxes: account.inboxes.map(inbox =>
        inbox.id === inboxId ? { ...inbox, ...change } : inbox,
      ),
    };
  });
}

export function followsUnownedConversations(account: NotificationPreferenceAccount): boolean {
  return account.inboxes.some(inbox => inbox.push_unowned);
}

export function applyAccountPush(
  accounts: NotificationPreferenceAccount[],
  accountId: number,
  pushEnabled: boolean,
): NotificationPreferenceAccount[] {
  return accounts.map(account =>
    account.id === accountId ? { ...account, push_enabled: pushEnabled } : account,
  );
}

export function applySelectedPushFlags(
  accounts: NotificationPreferenceAccount[],
  accountId: number,
  flags: string[],
): NotificationPreferenceAccount[] {
  return accounts.map(account =>
    account.id === accountId ? { ...account, selected_push_flags: flags } : account,
  );
}

export function applySavedAccountSettings(
  accounts: NotificationPreferenceAccount[],
  accountId: number,
  saved: SavedAccountPush,
): NotificationPreferenceAccount[] {
  return accounts.map(account => {
    if (account.id !== accountId) {
      return account;
    }
    return {
      ...account,
      push_enabled: saved.push_enabled,
      selected_push_flags: saved.selected_push_flags,
      all_push_flags: saved.all_push_flags,
    };
  });
}

export function orderedPreferenceAccounts(
  accounts: NotificationPreferenceAccount[],
): NotificationPreferenceAccount[] {
  return [...accounts]
    .map(account => ({
      ...account,
      inboxes: [...account.inboxes].sort((left, right) =>
        left.name.localeCompare(right.name, 'pt-BR'),
      ),
    }))
    .sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'));
}

export async function keepPreviousOnFailure<T>(previous: T, request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (isConnectivityError(error)) throw error;
    return previous;
  }
}
