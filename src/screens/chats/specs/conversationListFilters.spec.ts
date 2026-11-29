import type { Inbox } from '@/types/Inbox';
import type { Label } from '@/types';

import {
  channelMarkFor,
  channelsFromInboxes,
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
  it('maps inboxes and sidebar labels into the sheet', () => {
    expect(
      channelsFromInboxes([
        inbox({
          id: 4,
          name: 'Auth cria.chat',
          channelType: 'Channel::Whatsapp',
          provider: 'whatsapp_cloud',
        }),
        inbox({ id: 5, name: 'Instagram', channelType: 'Channel::Instagram' }),
        inbox({ id: 6, name: 'Hermano Avisa', channelType: 'Channel::Whatsapp', provider: 'avisa' }),
      ]),
    ).toEqual([
      {
        id: '4',
        name: 'Auth cria.chat',
        mark: 'phone',
        channelType: 'Channel::Whatsapp',
        medium: 'web',
        officialWhatsAppApi: true,
      },
      {
        id: '5',
        name: 'Instagram',
        mark: 'camera',
        channelType: 'Channel::Instagram',
        medium: 'web',
        officialWhatsAppApi: false,
      },
      {
        id: '6',
        name: 'Hermano Avisa',
        mark: 'phone',
        channelType: 'Channel::Whatsapp',
        medium: 'web',
        officialWhatsAppApi: false,
      },
    ]);

    expect(
      labelsOnSidebar([
        label({ title: 'cliente' }),
        label({ id: 2, title: 'interno', showOnSidebar: false }),
      ]),
    ).toEqual([{ id: 'cliente', name: 'cliente', color: '#3DDC4A' }]);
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

  it('reads the caption from the live channel and label', () => {
    const channels = [{ id: '4', name: 'Auth cria.chat', mark: 'phone' as const }];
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
