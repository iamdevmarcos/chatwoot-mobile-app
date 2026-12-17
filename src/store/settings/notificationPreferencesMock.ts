import { selectUser } from '@/store/auth/authSelectors';
import { getStore } from '@/store/storeAccessor';
import type { Account } from '@/types/Account';

import type {
  NotificationInboxPreferenceChange,
  NotificationInboxPreferenceResult,
  NotificationPreferenceAccount,
  NotificationPreferences,
  NotificationSettings,
  NotificationSettingsPayload,
} from './settingsTypes';

const MOCK_LATENCY_MS = 250;
const MOCK_INBOX_ID_STEP = 100;
const MOCK_USER_ID = 0;

const DEFAULT_PUSH_FLAGS = [
  'push_conversation_assignment',
  'push_assigned_conversation_new_message',
  'push_conversation_mention',
];

const ALL_PUSH_FLAGS = [
  'push_conversation_creation',
  'push_conversation_assignment',
  'push_assigned_conversation_new_message',
  'push_conversation_mention',
  'push_participating_conversation_new_message',
  'push_sla_missed_first_response',
  'push_sla_missed_next_response',
  'push_sla_missed_resolution',
  'push_unowned_conversation_new_message',
];

const FALLBACK_ACCOUNTS = [{ id: 1, name: 'Loja Centro', role: 'administrator' }];

const MOCK_INBOXES = [
  { name: 'WhatsApp Vendas', channel_type: 'Channel::Whatsapp' },
  { name: 'Instagram', channel_type: 'Channel::Api' },
  { name: 'Chat do site', channel_type: 'Channel::WebWidget' },
];

type MockAccountSeed = Pick<Account, 'id' | 'name' | 'role'>;

export function buildMockPreferences(accounts: MockAccountSeed[]): NotificationPreferences {
  const seeds = accounts.length > 0 ? accounts : FALLBACK_ACCOUNTS;
  return {
    accounts: seeds.map(seed => ({
      id: seed.id,
      name: seed.name,
      role: seed.role,
      push_enabled: true,
      unowned_visible: true,
      all_push_flags: ALL_PUSH_FLAGS,
      selected_push_flags: DEFAULT_PUSH_FLAGS,
      inboxes: MOCK_INBOXES.map((inbox, index) => ({
        id: seed.id * MOCK_INBOX_ID_STEP + index + 1,
        name: inbox.name,
        channel_type: inbox.channel_type,
        push_muted: false,
        push_unowned: false,
      })),
    })),
  };
}

export function applyMockInboxPreference(
  preferences: NotificationPreferences,
  inboxId: number,
  change: NotificationInboxPreferenceChange,
): NotificationPreferences {
  return {
    accounts: preferences.accounts.map(account => ({
      ...account,
      inboxes: account.inboxes.map(inbox =>
        inbox.id === inboxId ? { ...inbox, ...change } : inbox,
      ),
    })),
  };
}

export function applyMockAccountSettings(
  preferences: NotificationPreferences,
  accountId: number,
  payload: NotificationSettingsPayload,
): NotificationPreferences {
  const { push_enabled, selected_push_flags } = payload.notification_settings;
  return {
    accounts: preferences.accounts.map(account => {
      if (account.id !== accountId) {
        return account;
      }
      return {
        ...account,
        push_enabled: push_enabled ?? account.push_enabled,
        selected_push_flags: selected_push_flags ?? account.selected_push_flags,
      };
    }),
  };
}

function findMockAccount(
  preferences: NotificationPreferences,
  accountId: number,
): NotificationPreferenceAccount {
  const account = preferences.accounts.find(item => item.id === accountId);
  if (!account) {
    throw new Error(`Mock account ${accountId} not found`);
  }
  return account;
}

let currentPreferences: NotificationPreferences | null = null;

function readSessionAccounts(): MockAccountSeed[] {
  return selectUser(getStore().getState())?.accounts ?? [];
}

function ensurePreferences(): NotificationPreferences {
  if (!currentPreferences) {
    currentPreferences = buildMockPreferences(readSessionAccounts());
  }
  return currentPreferences;
}

function afterLatency<T>(produce: () => T): Promise<T> {
  return new Promise(resolve => {
    setTimeout(() => resolve(produce()), MOCK_LATENCY_MS);
  });
}

export function resetMockNotificationPreferences(): void {
  currentPreferences = null;
}

export function mockGetNotificationPreferences(): Promise<NotificationPreferences> {
  return afterLatency(() => ensurePreferences());
}

export function mockSetInboxPreferences({
  inboxId,
  change,
}: {
  inboxId: number;
  change: NotificationInboxPreferenceChange;
}): Promise<NotificationInboxPreferenceResult> {
  return afterLatency(() => {
    currentPreferences = applyMockInboxPreference(ensurePreferences(), inboxId, change);
    const inbox = currentPreferences.accounts
      .flatMap(account => account.inboxes)
      .find(item => item.id === inboxId);
    if (!inbox) {
      throw new Error(`Mock inbox ${inboxId} not found`);
    }
    return { id: inbox.id, push_muted: inbox.push_muted, push_unowned: inbox.push_unowned };
  });
}

export function mockUpdateAccountNotificationSettings({
  accountId,
  payload,
}: {
  accountId: number;
  payload: NotificationSettingsPayload;
}): Promise<NotificationSettings> {
  return afterLatency(() => {
    currentPreferences = applyMockAccountSettings(ensurePreferences(), accountId, payload);
    const account = findMockAccount(currentPreferences, accountId);
    return {
      id: accountId,
      user_id: MOCK_USER_ID,
      account_id: accountId,
      all_email_flags: [],
      selected_email_flags: [],
      all_push_flags: account.all_push_flags,
      selected_push_flags: account.selected_push_flags,
      push_enabled: account.push_enabled,
    };
  });
}
