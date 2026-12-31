import format from 'date-fns/format';
import fromUnixTime from 'date-fns/fromUnixTime';
import isSameDay from 'date-fns/isSameDay';

export const SECONDS_IN_DAY = 86400;
export const SECONDS_IN_HOUR = 3600;
export const SECONDS_IN_MINUTE = 60;
const URGENT_FROM_SECONDS = SECONDS_IN_HOUR;
const DAYS_FROM_SECONDS = 2 * SECONDS_IN_DAY;
const HOURS_ONLY_FROM_SECONDS = 3 * SECONDS_IN_HOUR;
const MINUTES_ONLY_FROM_SECONDS = 10 * SECONDS_IN_MINUTE;

export type ReplyWindowTone = 'urgent' | 'calm';

type ReplyWindowUnit = 'days' | 'hours' | 'minutes' | 'seconds';

type ReplyWindowParts = {
  showDays: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export type ReplyWindowCopy = {
  unit: (unit: ReplyWindowUnit, count: number | string) => string;
  today: (remaining: string, time: string) => string;
  otherDay: (remaining: string, date: string, time: string) => string;
};

type ReplyWindowConversation = {
  canReply: boolean;
  replyWindowExpiresAt?: number | null;
  replyWindowSeconds?: number | null;
};

const partsFor = (remainingSeconds: number): ReplyWindowParts => {
  const showDays = remainingSeconds >= DAYS_FROM_SECONDS;
  const totalHours = Math.floor(remainingSeconds / SECONDS_IN_HOUR);
  return {
    showDays,
    days: Math.floor(remainingSeconds / SECONDS_IN_DAY),
    hours: showDays ? totalHours % 24 : totalHours,
    minutes: Math.floor((remainingSeconds % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE),
    seconds: remainingSeconds % SECONDS_IN_MINUTE,
  };
};

const formatUnits = (
  parts: ReplyWindowParts,
  visibility: { days: boolean; hours: boolean; minutes: boolean; seconds: boolean },
  copy: ReplyWindowCopy,
) => {
  const units: [boolean, ReplyWindowUnit, number][] = [
    [visibility.days && parts.showDays, 'days', parts.days],
    [visibility.hours, 'hours', parts.hours],
    [visibility.minutes, 'minutes', parts.minutes],
    [visibility.seconds, 'seconds', parts.seconds],
  ];
  const visible: string[] = [];
  units.forEach(([include, unit, value]) => {
    if (!include) return;
    const count = visible.length ? String(value).padStart(2, '0') : value;
    visible.push(copy.unit(unit, count));
  });
  return visible.join(' ');
};

const shortLabel = (remainingSeconds: number, parts: ReplyWindowParts, copy: ReplyWindowCopy) => {
  if (parts.showDays) {
    return formatUnits(parts, { days: true, hours: true, minutes: false, seconds: false }, copy);
  }
  if (remainingSeconds >= HOURS_ONLY_FROM_SECONDS) {
    return formatUnits(parts, { days: false, hours: true, minutes: false, seconds: false }, copy);
  }
  if (remainingSeconds >= MINUTES_ONLY_FROM_SECONDS) {
    return formatUnits(
      parts,
      { days: false, hours: parts.hours > 0, minutes: true, seconds: false },
      copy,
    );
  }
  return formatUnits(
    parts,
    { days: false, hours: false, minutes: parts.minutes > 0, seconds: true },
    copy,
  );
};

const exactLabel = (parts: ReplyWindowParts, copy: ReplyWindowCopy) =>
  formatUnits(
    parts,
    {
      days: parts.showDays,
      hours: parts.showDays || parts.hours > 0,
      minutes: parts.showDays || parts.hours > 0 || parts.minutes > 0,
      seconds: true,
    },
    copy,
  );

export const remainingReplyWindowSeconds = (expiresAt: number, nowMs: number) =>
  Math.max(0, Math.floor(expiresAt - nowMs / 1000));

export const replyWindowTone = (remainingSeconds: number): ReplyWindowTone =>
  remainingSeconds < URGENT_FROM_SECONDS ? 'urgent' : 'calm';

export const describeReplyWindow = (expiresAt: number, nowMs: number, copy: ReplyWindowCopy) => {
  const remainingSeconds = remainingReplyWindowSeconds(expiresAt, nowMs);
  const parts = partsFor(remainingSeconds);
  const closesAt = fromUnixTime(expiresAt);
  const time = format(closesAt, 'HH:mm');
  const remaining = exactLabel(parts, copy);
  const message = isSameDay(closesAt, new Date(nowMs))
    ? copy.today(remaining, time)
    : copy.otherDay(remaining, format(closesAt, 'dd/MM'), time);

  return {
    remainingSeconds,
    shortLabel: shortLabel(remainingSeconds, parts, copy),
    message,
    tone: replyWindowTone(remainingSeconds),
  };
};

export const applyIncomingReplyWindow = (
  conversation: ReplyWindowConversation,
  lastIncomingAt: number | undefined,
) => {
  if (lastIncomingAt && conversation.replyWindowSeconds) {
    const expiresAt = lastIncomingAt + conversation.replyWindowSeconds;
    if (expiresAt <= (conversation.replyWindowExpiresAt || 0)) return;
    conversation.replyWindowExpiresAt = expiresAt;
  }
  conversation.canReply = true;
};
