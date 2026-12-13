import type { NotificationPreferenceAccount } from '@/store/settings/settingsTypes';

import {
  SETTINGS_PUSH_FLAGS,
  accountPushSummary,
  keepPreviousOnFailure,
  opensAccountDirectly,
  orderedPreferenceAccounts,
  setInboxMuted,
  systemNotificationsNeedSettings,
  toggleFlag,
} from '../notificationFlags';

function preferenceAccount(
  overrides: Partial<NotificationPreferenceAccount> = {},
): NotificationPreferenceAccount {
  return {
    id: 1,
    name: 'Loja',
    role: 'agent',
    push_enabled: true,
    all_push_flags: [],
    selected_push_flags: [],
    inboxes: [],
    ...overrides,
  };
}

describe('toggleFlag', () => {
  it('adds a flag that is off', () => {
    expect(toggleFlag(['push_conversation_mention'], SETTINGS_PUSH_FLAGS.newConversation)).toEqual([
      'push_conversation_mention',
      'push_conversation_creation',
    ]);
  });

  it('lists the push events the server actually sends', () => {
    expect(Object.values(SETTINGS_PUSH_FLAGS)).toEqual([
      'push_conversation_creation',
      'push_conversation_assignment',
      'push_assigned_conversation_new_message',
      'push_participating_conversation_new_message',
      'push_conversation_mention',
    ]);
  });

  it('removes a flag that is on and keeps the others', () => {
    expect(
      toggleFlag(
        [SETTINGS_PUSH_FLAGS.newConversation, SETTINGS_PUSH_FLAGS.assignedToMe],
        SETTINGS_PUSH_FLAGS.newConversation,
      ),
    ).toEqual([SETTINGS_PUSH_FLAGS.assignedToMe]);
  });
});

describe('accountPushSummary', () => {
  it('reports notifications on when the account is enabled and no inbox is muted', () => {
    expect(accountPushSummary({ pushEnabled: true, mutedInboxCount: 0 })).toBe('on');
  });

  it('reports notifications off when the account switch is off', () => {
    expect(accountPushSummary({ pushEnabled: false, mutedInboxCount: 2 })).toBe('off');
  });

  it('reports a partial setup when some inboxes are muted', () => {
    expect(accountPushSummary({ pushEnabled: true, mutedInboxCount: 1 })).toBe('partial');
  });
});

describe('setInboxMuted', () => {
  it('mutes only the chosen inbox and leaves the original list untouched', () => {
    const original = [
      preferenceAccount({
        id: 1,
        inboxes: [
          { id: 10, name: 'WhatsApp', channel_type: 'Channel::Whatsapp', push_muted: false },
          { id: 11, name: 'Email', channel_type: 'Channel::Email', push_muted: false },
        ],
      }),
      preferenceAccount({
        id: 2,
        name: 'Outra',
        inboxes: [{ id: 20, name: 'Site', channel_type: 'Channel::WebWidget', push_muted: false }],
      }),
    ];

    const next = setInboxMuted(original, 1, 10, true);

    expect(next[0]?.inboxes[0]?.push_muted).toBe(true);
    expect(next[0]?.inboxes[1]?.push_muted).toBe(false);
    expect(next[1]?.inboxes[0]?.push_muted).toBe(false);
    expect(original[0]?.inboxes[0]?.push_muted).toBe(false);
  });
});

describe('orderedPreferenceAccounts', () => {
  it('sorts accounts and inboxes by name without changing the input', () => {
    const original = [
      preferenceAccount({
        id: 2,
        name: 'Beta',
        inboxes: [
          { id: 2, name: 'Zap', channel_type: 'Channel::Whatsapp', push_muted: false },
          { id: 1, name: 'Email', channel_type: 'Channel::Email', push_muted: true },
        ],
      }),
      preferenceAccount({ id: 1, name: 'Alpha' }),
    ];

    expect(orderedPreferenceAccounts(original).map(account => account.name)).toEqual([
      'Alpha',
      'Beta',
    ]);
    expect(orderedPreferenceAccounts(original)[1]?.inboxes.map(inbox => inbox.name)).toEqual([
      'Email',
      'Zap',
    ]);
    expect(original.map(account => account.name)).toEqual(['Beta', 'Alpha']);
  });
});

describe('opensAccountDirectly', () => {
  it('opens the account screen when the user has a single account', () => {
    expect(opensAccountDirectly(1)).toBe(true);
  });

  it('opens the account list when the user has none or several accounts', () => {
    expect(opensAccountDirectly(0)).toBe(false);
    expect(opensAccountDirectly(2)).toBe(false);
  });
});

describe('systemNotificationsNeedSettings', () => {
  it('asks for system settings when notifications are blocked or denied', () => {
    expect(systemNotificationsNeedSettings('blocked')).toBe(true);
    expect(systemNotificationsNeedSettings('denied')).toBe(true);
  });

  it('leaves the system button hidden when notifications are allowed', () => {
    expect(systemNotificationsNeedSettings('granted')).toBe(false);
  });
});

describe('keepPreviousOnFailure', () => {
  it('returns the saved value when the request succeeds', async () => {
    const previous = preferenceAccount({ push_enabled: true });
    const saved = preferenceAccount({ push_enabled: false });

    await expect(keepPreviousOnFailure(previous, async () => saved)).resolves.toBe(saved);
  });

  it('returns the previous value when the request fails', async () => {
    const previous = preferenceAccount({ push_enabled: true });

    await expect(
      keepPreviousOnFailure(previous, async () => {
        throw new Error('offline');
      }),
    ).resolves.toBe(previous);
  });
});
