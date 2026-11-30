import type { Message } from '@/types/Message';
import {
  canDeleteConversation,
  conversationMoreActionKeys,
  isValidTranscriptEmail,
  matchConversationMessages,
  messageSearchText,
  snoozeUntilTimestamp,
} from '../moreActionsLogic';

const message = (overrides: Partial<Message> = {}): Message =>
  ({
    id: 1,
    content: 'Olá Pedro',
    transcribedText: null,
    attachments: [],
    ...overrides,
  }) as Message;

describe('conversation more actions', () => {
  it('lists the web menu actions for an open conversation', () => {
    expect(conversationMoreActionKeys({ status: 'open', muted: false, isAdmin: true })).toEqual([
      'resolve',
      'snooze',
      'pending',
      'search',
      'mute',
      'send_transcript',
      'delete',
    ]);
  });

  it('hides snooze and pending when the conversation is already parked', () => {
    expect(conversationMoreActionKeys({ status: 'pending', muted: true, isAdmin: false })).toEqual([
      'open',
      'search',
      'unmute',
      'send_transcript',
    ]);
  });

  it('restricts delete to administrators', () => {
    expect(canDeleteConversation('administrator')).toBe(true);
    expect(canDeleteConversation('agent')).toBe(false);
  });

  it('computes snooze timestamps and leaves next-reply open-ended', () => {
    const now = new Date('2026-11-30T14:00:00');
    expect(snoozeUntilTimestamp('until_next_reply', now)).toBeNull();
    expect(snoozeUntilTimestamp('until_tomorrow', now)).toBeGreaterThan(getUnix(now));
    expect(snoozeUntilTimestamp('until_next_week', now)).toBeGreaterThan(
      snoozeUntilTimestamp('until_tomorrow', now) as number,
    );
  });

  it('matches messages by content, transcript and attachment name', () => {
    const messages = [
      message({ id: 1, content: 'RADAR atualizado' }),
      message({ id: 2, content: 'oi', transcribedText: 'áudio do radar' }),
      message({
        id: 3,
        content: '',
        attachments: [{ fileName: 'proposta.pdf' } as never],
      }),
    ];
    expect(matchConversationMessages(messages, 'radar').map(item => item.id)).toEqual([1, 2]);
    expect(matchConversationMessages(messages, 'proposta').map(item => item.id)).toEqual([3]);
    expect(matchConversationMessages(messages, '   ')).toEqual([]);
    expect(messageSearchText(messages[0])).toContain('radar');
  });

  it('rejects incomplete transcript emails', () => {
    expect(isValidTranscriptEmail('pedro@cria.chat')).toBe(true);
    expect(isValidTranscriptEmail('pedro@')).toBe(false);
    expect(isValidTranscriptEmail('')).toBe(false);
  });
});

const getUnix = (date: Date) => Math.floor(date.getTime() / 1000);
