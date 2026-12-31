import type { Inbox } from '@/types/Inbox';
import type { Label } from '@/types';

import {
  buildChatsFilterCaption,
  channelMarkFor,
  channelsFromInboxes,
  conversationIsNew,
  conversationMatchesScope,
  EMPTY_SCOPE,
  inboxFilterFor,
  inboxViewCaption,
  labelsOnSidebar,
  queryFromScope,
  sameScope,
  scopeForInbox,
  scopeSummary,
  toggleScopeLabel,
} from '../conversationListFilters';

const inbox = (overrides: Partial<Inbox>): Inbox => ({
  id: 1,
  avatarUrl: '',
  channelId: 1,
  name: 'Comercial',
  channelType: 'Channel::WebWidget',
  phoneNumber: '',
  medium: 'web',
  ...overrides,
});

const label = (overrides: Partial<Label>): Label => ({
  id: 1,
  title: 'cliente',
  description: '',
  color: '#3DDC4A',
  showOnSidebar: true,
  ...overrides,
});

const conversation = {
  inboxId: 7,
  labels: ['cliente'],
  firstReplyCreatedAt: 10,
  waitingSince: null,
};

describe('conversation list filters', () => {
  it('maps inboxes and sidebar labels into the sheet in alphabetical order', () => {
    expect(
      channelsFromInboxes([
        inbox({ id: 5, name: 'Instagram', channelType: 'Channel::Instagram' }),
        inbox({
          id: 4,
          name: 'Auth cria.chat',
          channelType: 'Channel::Whatsapp',
          provider: 'whatsapp_cloud',
        }),
        inbox({
          id: 6,
          name: 'Hermano Avisa',
          channelType: 'Channel::Whatsapp',
          provider: 'avisa',
        }),
        inbox({ id: 10, name: '10. Z', channelType: 'Channel::Api' }),
        inbox({ id: 2, name: '2. Com. CriaChat', channelType: 'Channel::Api' }),
      ]),
    ).toEqual([
      {
        id: '2',
        name: '2. Com. CriaChat',
        mark: 'chat',
        channelType: 'Channel::Api',
        medium: 'web',
        officialWhatsAppApi: false,
      },
      {
        id: '10',
        name: '10. Z',
        mark: 'chat',
        channelType: 'Channel::Api',
        medium: 'web',
        officialWhatsAppApi: false,
      },
      {
        id: '4',
        name: 'Auth cria.chat',
        mark: 'phone',
        channelType: 'Channel::Whatsapp',
        medium: 'web',
        officialWhatsAppApi: true,
      },
      {
        id: '6',
        name: 'Hermano Avisa',
        mark: 'phone',
        channelType: 'Channel::Whatsapp',
        medium: 'web',
        officialWhatsAppApi: false,
      },
      {
        id: '5',
        name: 'Instagram',
        mark: 'camera',
        channelType: 'Channel::Instagram',
        medium: 'web',
        officialWhatsAppApi: false,
      },
    ]);

    expect(
      labelsOnSidebar([
        label({ id: 3, title: 'Lead', color: '#8FBF4A' }),
        label({ title: 'cliente' }),
        label({ id: 2, title: 'interno', showOnSidebar: false }),
        label({ id: 4, title: 'acompanhar', color: '#22C7D6' }),
      ]),
    ).toEqual([
      { id: 'acompanhar', name: 'acompanhar', color: '#22C7D6' },
      { id: 'cliente', name: 'cliente', color: '#3DDC4A' },
      { id: 'Lead', name: 'Lead', color: '#8FBF4A' },
    ]);
  });

  it('sends channel, labels and unattended in the same query', () => {
    expect(queryFromScope(EMPTY_SCOPE)).toEqual({ inboxId: 0 });
    expect(
      queryFromScope({ channelId: '4', labelIds: ['cliente', 'lead'], unattended: true }),
    ).toEqual({ inboxId: 4, labels: ['cliente', 'lead'], conversationType: 'unattended' });
  });

  it('drops a channel id that cannot be sent to the API', () => {
    expect(queryFromScope({ ...EMPTY_SCOPE, channelId: 'auth' })).toEqual({ inboxId: 0 });
  });

  it('keeps a conversation in the channel with any of the labels', () => {
    expect(conversationMatchesScope(conversation, EMPTY_SCOPE)).toBe(true);
    expect(
      conversationMatchesScope(conversation, {
        channelId: '7',
        labelIds: ['lead', 'cliente'],
        unattended: false,
      }),
    ).toBe(true);
    expect(
      conversationMatchesScope(
        { ...conversation, waitingSince: 20 },
        { ...EMPTY_SCOPE, unattended: true },
      ),
    ).toBe(true);
  });

  it('rejects a conversation that misses any part of the scope', () => {
    const scope = { channelId: '7', labelIds: ['cliente'], unattended: false };
    expect(conversationMatchesScope({ ...conversation, inboxId: 8 }, scope)).toBe(false);
    expect(conversationMatchesScope({ ...conversation, labels: null }, scope)).toBe(false);
    expect(conversationMatchesScope(conversation, { ...scope, unattended: true })).toBe(false);
  });

  it('compares scopes regardless of the label order', () => {
    const scope = { channelId: '7', labelIds: ['a', 'b'], unattended: false };
    expect(sameScope(scope, { ...scope, labelIds: ['b', 'a'] })).toBe(true);
    expect(sameScope(scope, { ...scope, labelIds: ['a'] })).toBe(false);
    expect(sameScope(scope, { ...scope, channelId: null })).toBe(false);
  });

  it('turns a label on and off without touching the channel', () => {
    const scope = { ...EMPTY_SCOPE, channelId: '7' };
    const selected = toggleScopeLabel(scope, 'lead');
    expect(selected).toEqual({ ...scope, labelIds: ['lead'] });
    expect(toggleScopeLabel(selected, 'lead')).toEqual(scope);
  });

  it('summarizes the channel and labels in one line', () => {
    const channels = channelsFromInboxes([inbox({ id: 7, name: 'Com. Brasil' })]);
    expect(scopeSummary(EMPTY_SCOPE, channels)).toBeNull();
    expect(scopeSummary({ ...EMPTY_SCOPE, channelId: '99' }, channels)).toBeNull();
    expect(
      scopeSummary({ ...EMPTY_SCOPE, channelId: '7', labelIds: ['quente', 'lead'] }, channels),
    ).toBe('Com. Brasil · quente +1');
  });

  it('keeps showing the inbox that was saved with the filters', () => {
    const saved = scopeForInbox(EMPTY_SCOPE, inboxFilterFor('7'));
    expect(saved).toEqual({ ...EMPTY_SCOPE, channelId: '7' });
    expect(scopeForInbox(saved, inboxFilterFor(null))).toEqual(EMPTY_SCOPE);
  });

  it('builds a caption with view, status and sort segments', () => {
    const channels = [
      {
        id: '4',
        name: 'Auth cria.chat',
        mark: 'phone' as const,
        channelType: 'Channel::Whatsapp' as const,
        medium: 'whatsapp',
        officialWhatsAppApi: true,
      },
    ];
    const labels = [{ id: 'cliente', name: 'cliente', color: '#3DDC4A' }];

    expect(
      buildChatsFilterCaption({
        view: { kind: 'conversations', id: 'all' },
        channels,
        labels,
        status: 'open',
        sortBy: 'latest',
        statusLabel: id => `status:${id}`,
        sortLabel: id => `sort:${id}`,
      }),
    ).toBeNull();

    expect(
      buildChatsFilterCaption({
        view: { kind: 'channel', id: '4' },
        channels,
        labels,
        status: 'resolved',
        sortBy: 'sort_on_priority',
        statusLabel: id => `status:${id}`,
        sortLabel: id => `sort:${id}`,
      }),
    ).toEqual({
      title: 'Auth cria.chat · status:resolved · sort:sort_on_priority',
      dot: null,
    });
  });

  it('reads the caption from the live channel and label', () => {
    const channels = [
      {
        id: '4',
        name: 'Auth cria.chat',
        mark: 'phone' as const,
        channelType: 'Channel::Whatsapp' as const,
        medium: 'whatsapp',
        officialWhatsAppApi: true,
      },
    ];
    const labels = [{ id: 'cliente', name: 'cliente', color: '#3DDC4A' }];

    expect(inboxViewCaption({ kind: 'conversations', id: 'all' }, channels, labels)).toBeNull();
    expect(inboxViewCaption({ kind: 'channel', id: '4' }, channels, labels)).toEqual({
      title: 'Auth cria.chat',
      dot: null,
    });
    expect(inboxViewCaption({ kind: 'label', id: 'cliente' }, channels, labels)).toEqual({
      title: 'cliente',
      dot: '#3DDC4A',
    });
    expect(inboxViewCaption({ kind: 'channel', id: 'missing' }, channels, labels)).toEqual({
      title: '',
      dot: null,
    });
  });

  it('shows Nova only for an unseen assignment that belongs to the current agent', () => {
    expect(conversationIsNew({ assigneeId: 7, currentUserId: 7, assignmentUnseen: true })).toBe(
      true,
    );
    expect(conversationIsNew({ assigneeId: 7, currentUserId: 8, assignmentUnseen: true })).toBe(
      false,
    );
    expect(conversationIsNew({ assigneeId: 7, currentUserId: 7, assignmentUnseen: false })).toBe(
      false,
    );
    expect(conversationIsNew({ assigneeId: null, currentUserId: 7, assignmentUnseen: true })).toBe(
      false,
    );
  });

  it('picks the channel mark from the inbox type', () => {
    expect(channelMarkFor('Channel::Whatsapp', '')).toBe('phone');
    expect(channelMarkFor('Channel::TwilioSms', 'whatsapp')).toBe('phone');
    expect(channelMarkFor('Channel::TwilioSms', 'sms')).toBe('chat');
    expect(channelMarkFor('Channel::Instagram', '')).toBe('camera');
    expect(channelMarkFor('Channel::FacebookPage', '')).toBe('people');
    expect(channelMarkFor('Channel::Email', '')).toBe('mail');
    expect(channelMarkFor('Channel::Api', '')).toBe('chat');
  });
});
