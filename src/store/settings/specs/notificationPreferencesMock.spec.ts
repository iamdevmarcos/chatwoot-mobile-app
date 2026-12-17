import {
  applyMockAccountSettings,
  applyMockInboxPreference,
  buildMockPreferences,
} from '../notificationPreferencesMock';

const accounts = [
  { id: 1, name: 'Loja', role: 'administrator' },
  { id: 2, name: 'Suporte', role: 'agent' },
];

describe('buildMockPreferences', () => {
  it('seeds one entry per account with the default push flags and quiet inboxes', () => {
    const { accounts: seeded } = buildMockPreferences(accounts);

    expect(seeded.map(account => account.name)).toEqual(['Loja', 'Suporte']);
    expect(seeded[0]?.selected_push_flags).toEqual([
      'push_conversation_assignment',
      'push_assigned_conversation_new_message',
      'push_conversation_mention',
    ]);
    expect(seeded[0]?.inboxes.every(inbox => !inbox.push_muted && !inbox.push_unowned)).toBe(true);
    expect(seeded[0]?.unowned_visible).toBe(true);
  });

  it('gives inboxes unique ids across accounts', () => {
    const ids = buildMockPreferences(accounts).accounts.flatMap(account =>
      account.inboxes.map(inbox => inbox.id),
    );

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('falls back to a sample account when the session has none', () => {
    expect(buildMockPreferences([]).accounts).toHaveLength(1);
  });
});

describe('applyMockInboxPreference', () => {
  it('updates only the chosen inbox', () => {
    const original = buildMockPreferences(accounts);
    const inboxId = original.accounts[0]?.inboxes[0]?.id ?? 0;

    const next = applyMockInboxPreference(original, inboxId, { push_unowned: true });

    expect(next.accounts[0]?.inboxes[0]?.push_unowned).toBe(true);
    expect(next.accounts[0]?.inboxes[1]?.push_unowned).toBe(false);
    expect(original.accounts[0]?.inboxes[0]?.push_unowned).toBe(false);
  });

  it('leaves everything as is when the inbox does not exist', () => {
    const original = buildMockPreferences(accounts);

    expect(applyMockInboxPreference(original, 999999, { push_muted: true })).toEqual(original);
  });
});

describe('applyMockAccountSettings', () => {
  it('switches push off for one account and keeps its flags', () => {
    const original = buildMockPreferences(accounts);

    const next = applyMockAccountSettings(original, 2, {
      notification_settings: { push_enabled: false },
    });

    expect(next.accounts[1]?.push_enabled).toBe(false);
    expect(next.accounts[1]?.selected_push_flags).toEqual(
      original.accounts[1]?.selected_push_flags,
    );
    expect(next.accounts[0]?.push_enabled).toBe(true);
  });

  it('replaces the selected flags when they are sent', () => {
    const next = applyMockAccountSettings(buildMockPreferences(accounts), 1, {
      notification_settings: { selected_push_flags: ['push_conversation_creation'] },
    });

    expect(next.accounts[0]?.selected_push_flags).toEqual(['push_conversation_creation']);
  });
});
