import type { Inbox } from '@/types/Inbox';
import type { Label } from '@/types';

import {
  buildChatsFilterCaption,
  channelMarkFor,
  channelsFromInboxes,
  conversationIsNew,
  conversationMatchesView,
  inboxViewCaption,
  labelsOnSidebar,
  queryFromInboxView,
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

  it('builds the conversation query for channel, label and unattended', () => {
    expect(queryFromInboxView({ kind: 'channel', id: '4' })).toEqual({ inboxId: 4 });
    expect(queryFromInboxView({ kind: 'label', id: 'cliente' })).toEqual({
      inboxId: 0,
      labels: ['cliente'],
    });
    expect(queryFromInboxView({ kind: 'conversations', id: 'unattended' })).toEqual({
      inboxId: 0,
      conversationType: 'unattended',
    });
    expect(queryFromInboxView({ kind: 'conversations', id: 'all' })).toEqual({ inboxId: 0 });
  });

  it('drops a channel id or label that cannot be sent to the API', () => {
    expect(queryFromInboxView({ kind: 'channel', id: 'auth' })).toEqual({ inboxId: 0 });
    expect(queryFromInboxView({ kind: 'label', id: '' })).toEqual({ inboxId: 0 });
  });

  it('keeps a conversation that matches the selected view', () => {
    expect(conversationMatchesView(conversation, { kind: 'conversations', id: 'all' })).toBe(true);
    expect(conversationMatchesView(conversation, { kind: 'channel', id: '7' })).toBe(true);
    expect(conversationMatchesView(conversation, { kind: 'label', id: 'cliente' })).toBe(true);
    expect(
      conversationMatchesView(
        { ...conversation, firstReplyCreatedAt: null },
        { kind: 'conversations', id: 'unattended' },
      ),
    ).toBe(true);
    expect(
      conversationMatchesView(
        { ...conversation, waitingSince: 20 },
        { kind: 'conversations', id: 'unattended' },
      ),
    ).toBe(true);
  });

  it('rejects a conversation outside the selected channel, label or attendance', () => {
    expect(conversationMatchesView(conversation, { kind: 'channel', id: '8' })).toBe(false);
    expect(conversationMatchesView(conversation, { kind: 'label', id: 'lead' })).toBe(false);
    expect(
      conversationMatchesView({ ...conversation, labels: [] }, { kind: 'label', id: 'cliente' }),
    ).toBe(false);
    expect(conversationMatchesView(conversation, { kind: 'conversations', id: 'unattended' })).toBe(
      false,
    );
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
