import { format, fromUnixTime } from 'date-fns';

import {
  applyIncomingReplyWindow,
  describeReplyWindow,
  type ReplyWindowCopy,
} from '@/utils/replyWindow';

const copy: ReplyWindowCopy = {
  unit: (unit, count) => {
    const suffix = { days: 'd', hours: 'h', minutes: 'min', seconds: 's' }[unit];
    return `${count}${suffix}`;
  },
  today: (remaining, time) => `A janela de resposta fecha em ${remaining} (às ${time}).`,
  otherDay: (remaining, date, time) =>
    `A janela de resposta fecha em ${remaining} (${date} às ${time}).`,
};

const NOW = Date.parse('2026-12-03T06:00:00Z');

describe('describeReplyWindow', () => {
  it('shows hours on the chip and the full sentence for the same day', () => {
    const expiresAt = Math.floor(NOW / 1000) + 14 * 3600 + 3 * 60 + 17;
    const described = describeReplyWindow(expiresAt, NOW, copy);
    const time = format(fromUnixTime(expiresAt), 'HH:mm');

    expect(described.shortLabel).toBe('14h');
    expect(described.tone).toBe('calm');
    expect(described.message).toBe(`A janela de resposta fecha em 14h 03min 17s (às ${time}).`);
  });

  it('uses the date when the window closes on another day', () => {
    const expiresAt = Math.floor(NOW / 1000) + 2 * 86400;
    const described = describeReplyWindow(expiresAt, NOW, copy);
    const time = format(fromUnixTime(expiresAt), 'HH:mm');
    const date = format(fromUnixTime(expiresAt), 'dd/MM');

    expect(described.shortLabel).toBe('2d 00h');
    expect(described.message).toBe(
      `A janela de resposta fecha em 2d 00h 00min 00s (${date} às ${time}).`,
    );
  });

  it('turns urgent below one hour and keeps hours with minutes under three hours', () => {
    const urgent = describeReplyWindow(Math.floor(NOW / 1000) + 42 * 60, NOW, copy);
    expect(urgent.shortLabel).toBe('42min');
    expect(urgent.tone).toBe('urgent');

    const underThreeHours = describeReplyWindow(
      Math.floor(NOW / 1000) + 2 * 3600 + 5 * 60,
      NOW,
      copy,
    );
    expect(underThreeHours.shortLabel).toBe('2h 05min');
    expect(underThreeHours.tone).toBe('calm');
  });

  it('counts seconds in the last minute and stops at zero', () => {
    const almostClosed = describeReplyWindow(Math.floor(NOW / 1000) + 30, NOW, copy);
    expect(almostClosed.shortLabel).toBe('30s');
    expect(almostClosed.message).toContain('fecha em 30s (às');
    expect(almostClosed.tone).toBe('urgent');

    const closed = describeReplyWindow(Math.floor(NOW / 1000) - 5, NOW, copy);
    expect(closed.remainingSeconds).toBe(0);
    expect(closed.shortLabel).toBe('0s');
  });
});

describe('applyIncomingReplyWindow', () => {
  it('opens the reply when the channel has no messaging window', () => {
    const conversation = { canReply: false };
    applyIncomingReplyWindow(conversation, 20);
    expect(conversation.canReply).toBe(true);
  });
});
