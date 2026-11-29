import { conversationMatchesInbox, InboxConversation, InboxView } from '../inboxCatalog';

const conversation: InboxConversation = {
  assignee: 'mine',
  unattended: false,
  channelId: 'instagram',
  labelId: 'cliente',
};

describe('conversationMatchesInbox', () => {
  it('keeps a conversation in the default inbox', () => {
    const view: InboxView = { kind: 'conversations', id: 'all' };

    expect(conversationMatchesInbox(conversation, view, 'all')).toBe(true);
    expect(conversationMatchesInbox(conversation, view, 'mine')).toBe(true);
  });

  it('drops a conversation that is outside the assignee, attendance, channel or label', () => {
    expect(
      conversationMatchesInbox(conversation, { kind: 'conversations', id: 'all' }, 'unassigned'),
    ).toBe(false);
    expect(
      conversationMatchesInbox(conversation, { kind: 'conversations', id: 'unattended' }, 'all'),
    ).toBe(false);
    expect(conversationMatchesInbox(conversation, { kind: 'channel', id: 'email' }, 'all')).toBe(
      false,
    );
    expect(
      conversationMatchesInbox(
        { ...conversation, labelId: null },
        { kind: 'label', id: 'cliente' },
        'all',
      ),
    ).toBe(false);
  });

  it('matches a channel only together with the selected assignee', () => {
    const view: InboxView = { kind: 'channel', id: 'instagram' };

    expect(conversationMatchesInbox(conversation, view, 'mine')).toBe(true);
    expect(conversationMatchesInbox(conversation, view, 'unassigned')).toBe(false);
  });
});
