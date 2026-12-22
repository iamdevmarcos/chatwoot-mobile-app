import type { Message } from '@/types';

import {
  buildMyDay,
  EMPTY_MARKS,
  markHandled,
  markSnoozed,
  pruneMarks,
  repliedSince,
  snoozeChoices,
  snoozeUntil,
} from '../myDayModel';
import { appointment, conversation, hoursFromNow, NOW, opportunity } from './fixtures';

const queue = (
  opportunities: ReturnType<typeof opportunity>[],
  appointments: ReturnType<typeof appointment>[] = [],
  marks = EMPTY_MARKS,
  now = NOW,
) => buildMyDay({ opportunities, appointments, conversations: [] }, marks, now);

describe('buildMyDay', () => {
  it('orders closing windows, then the longest wait, then visits', () => {
    const items = queue(
      [
        opportunity(1, { awaitingReplySince: hoursFromNow(-1) }),
        opportunity(2, { awaitingReplySince: hoursFromNow(-3) }),
        opportunity(3, { whatsappWindowExpiresAt: hoursFromNow(1) }),
        opportunity(4),
      ],
      [appointment(9, 4, hoursFromNow(2))],
    );

    expect(items.map(item => [item.conversationId, item.reason, item.action])).toEqual([
      [3, 'window', 'write'],
      [2, 'waiting', 'reply'],
      [1, 'waiting', 'reply'],
      [4, 'visit', 'confirm'],
    ]);
  });

  it('shows one card with the most urgent reason and replies when the customer waits', () => {
    const items = queue(
      [
        opportunity(1, {
          awaitingReplySince: hoursFromNow(-23),
          whatsappWindowExpiresAt: hoursFromNow(1),
        }),
      ],
      [appointment(9, 1, hoursFromNow(2))],
    );

    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ reason: 'window', action: 'reply', canSuggest: false });
  });

  it('leaves out closed deals, resolved conversations and expired windows', () => {
    const waiting = { awaitingReplySince: hoursFromNow(-1) };
    expect(
      queue([
        opportunity(1, waiting, { status: 'won' }),
        opportunity(2, waiting, { status: 'lost' }),
        opportunity(3, waiting, { archivedAt: hoursFromNow(-2) }),
        opportunity(4, { ...waiting, status: 'resolved' }),
        opportunity(5, { whatsappWindowExpiresAt: hoursFromNow(-1) }),
        opportunity(6, {}, { conversations: [] }),
      ]),
    ).toEqual([]);
  });

  it('does not suggest a message for a visit when the window is closed', () => {
    const [item] = queue(
      [opportunity(1, { whatsappWindowExpiresAt: hoursFromNow(-1) })],
      [appointment(9, 1, hoursFromNow(2))],
    );
    expect(item).toMatchObject({ reason: 'visit', canSuggest: false });
  });

  it('drops visits that already started or have no opportunity', () => {
    expect(
      queue(
        [opportunity(1)],
        [appointment(8, 1, hoursFromNow(-1)), appointment(9, 7, hoursFromNow(1))],
      ),
    ).toEqual([]);
  });

  it('keeps a handled customer out until a new message arrives', () => {
    const waiting = opportunity(1, { awaitingReplySince: hoursFromNow(-1) });
    const marks = markHandled(EMPTY_MARKS, queue([waiting])[0], NOW);

    expect(queue([waiting], [], marks)).toEqual([]);
    expect(
      queue([opportunity(1, { awaitingReplySince: hoursFromNow(-0.1) })], [], marks),
    ).toHaveLength(1);
  });

  it('brings a snoozed customer back after the chosen time', () => {
    const waiting = opportunity(1, { awaitingReplySince: hoursFromNow(-1) });
    const marks = markSnoozed(EMPTY_MARKS, 1, snoozeUntil('hour', NOW));

    expect(queue([waiting], [], marks)).toEqual([]);
    expect(queue([waiting], [], marks, new Date(hoursFromNow(1.1)))).toHaveLength(1);
  });
});

describe('conversations without an opportunity', () => {
  const build = (
    conversations: ReturnType<typeof conversation>[],
    opportunities: ReturnType<typeof opportunity>[] = [],
    marks = EMPTY_MARKS,
  ) => buildMyDay({ opportunities, appointments: [], conversations }, marks, NOW);
  const seconds = (hours: number) => Date.parse(hoursFromNow(hours)) / 1000;
  const lastMessage = (fields: Partial<Message>) => ({
    messages: [{ id: 1, content: 'Oi', private: false, messageType: 0, ...fields } as Message],
  });

  it('lists customers waiting for a reply, the closing window first', () => {
    const items = build([
      conversation(1),
      conversation(2, { replyWindowExpiresAt: seconds(1) }),
      conversation(3, { replyWindowExpiresAt: seconds(-1) }),
    ]);
    expect(items.map(item => [item.conversationId, item.reason, item.action])).toEqual([
      [2, 'window', 'reply'],
      [1, 'waiting', 'reply'],
      [3, 'waiting', 'reply'],
    ]);
    expect(items[0]).toMatchObject({ name: 'Contato 2', inboxId: 5, canSuggest: false });
  });

  it('leaves out answered and closed conversations', () => {
    expect(
      build([
        conversation(1, { waitingSince: 0 }),
        conversation(2, { status: 'resolved' }),
        conversation(3, lastMessage({ messageType: 1, status: 'sent' })),
        conversation(4, { messages: [] }),
      ]),
    ).toEqual([]);
  });

  it('keeps waiting after a private note or a reply that failed', () => {
    expect(
      build([
        conversation(1, lastMessage({ messageType: 1, private: true })),
        conversation(2, lastMessage({ messageType: 1, status: 'failed' })),
      ]),
    ).toHaveLength(2);
  });

  it('shows one card, with the opportunity details, when both sources have it', () => {
    const linked = opportunity(1, { awaitingReplySince: hoursFromNow(-1) });
    const items = build([conversation(1)], [linked]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ subject: 'Plano anual', conversation: { id: 1 } });
    expect(build([conversation(1)], [linked], markHandled(EMPTY_MARKS, items[0], NOW))).toEqual([]);
  });

  it('hides a handled customer until the next wait', () => {
    const marks = markHandled(EMPTY_MARKS, build([conversation(1)])[0], NOW);
    expect(build([conversation(1)], [], marks)).toEqual([]);
    expect(build([conversation(1, { waitingSince: seconds(-0.1) })], [], marks)).toHaveLength(1);
  });
});

describe('snooze and marks', () => {
  it('offers the evening only while it is still ahead', () => {
    expect(snoozeChoices(NOW)).toEqual(['hour', 'evening', 'tomorrow']);
    expect(snoozeChoices(new Date(2026, 11, 22, 18))).toEqual(['hour', 'tomorrow']);
  });

  it('prunes expired marks', () => {
    const past = NOW.getTime() - 1;
    expect(pruneMarks({ snoozed: { 1: past }, handled: { a: past, b: 0 } }, NOW)).toEqual({
      snoozed: {},
      handled: { a: past },
    });
  });
});

describe('repliedSince', () => {
  const openedAt = NOW.getTime();
  const message = (fields: Partial<Message>) =>
    ({
      messageType: 1,
      private: false,
      status: 'sent',
      createdAt: openedAt / 1000 + 5,
      ...fields,
    }) as Message;

  it('accepts a delivered reply', () => {
    expect(repliedSince([message({})], openedAt)).toBe(true);
  });

  it('ignores notes, customer messages, old replies and unsent replies', () => {
    expect(
      repliedSince(
        [
          message({ private: true }),
          message({ messageType: 0 }),
          message({ createdAt: openedAt / 1000 - 60 }),
          message({ status: 'failed' }),
          message({ status: 'progress' }),
          message({ status: 'scheduled' }),
        ],
        openedAt,
      ),
    ).toBe(false);
  });
});
