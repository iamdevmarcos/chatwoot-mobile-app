import { MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import { buildMessageList } from '../messageListItems';

const today = new Date(2026, 2, 8).getTime();
const calendar = { today, locale: 'en' };
const noon = new Date(2026, 2, 8, 12).getTime() / 1000;
const yesterday = new Date(2026, 2, 7, 23, 59).getTime() / 1000;

function message(id: number, fields: Partial<Message> = {}): Message {
  return {
    id,
    attachments: [],
    content: 'Hello',
    contentType: 'text',
    conversationId: 1,
    createdAt: noon,
    echoId: null,
    inboxId: 1,
    messageType: MESSAGE_TYPES.INCOMING,
    private: false,
    senderId: 2,
    sourceId: null,
    status: 'sent',
    lastNonActivityMessage: null,
    ...fields,
  };
}

describe('buildMessageList', () => {
  it('groups adjacent messages once per local day without mutating the stored messages', () => {
    const first = Object.freeze(message(3, { createdAt: noon + 1 }));
    const second = Object.freeze(message(2));
    const third = Object.freeze(message(1, { createdAt: yesterday }));
    const rows = buildMessageList([first, second, third], calendar);

    expect(rows).toMatchObject([
      {
        id: 3,
        groupWithNext: true,
        groupWithPrevious: false,
        sameSenderAsAbove: true,
        shouldRenderAvatar: false,
      },
      {
        id: 2,
        groupWithNext: false,
        groupWithPrevious: true,
        sameSenderAsBelow: true,
        shouldRenderAvatar: true,
      },
      { date: 'Today' },
      { id: 1, groupWithPrevious: false, sameSenderAsBelow: false, shouldRenderAvatar: true },
      { date: 'Yesterday' },
    ]);
    expect(first).not.toHaveProperty('groupWithNext');
  });

  it('separates sides, minutes, failed messages, scheduled messages and templates', () => {
    const rows = buildMessageList(
      [
        message(7, { messageType: MESSAGE_TYPES.OUTGOING, createdAt: noon + 61 }),
        message(6, { createdAt: noon + 60 }),
        message(5),
        message(4, { status: 'failed' }),
        message(3, { status: 'scheduled' }),
        message(2, { messageType: MESSAGE_TYPES.TEMPLATE }),
        message(1, { messageType: MESSAGE_TYPES.TEMPLATE }),
      ],
      calendar,
    );

    expect(rows[0]).toMatchObject({ sideChangedFromAbove: true });
    for (const row of rows) {
      if ('date' in row) continue;
      expect(row.groupWithNext).toBe(false);
      expect(row.groupWithPrevious).toBe(false);
    }
  });

  it('uses the requested day and locale for relative dates and handles empty histories', () => {
    const messages = [message(1)];
    const tomorrow = new Date(2026, 2, 9).getTime();
    expect(buildMessageList(messages, { today, locale: 'pt_BR' })[1]).toEqual({ date: 'Hoje' });
    expect(buildMessageList(messages, { today: tomorrow, locale: 'en' })[1]).toEqual({
      date: 'Yesterday',
    });
    expect(buildMessageList([], calendar)).toEqual([]);
  });
});
