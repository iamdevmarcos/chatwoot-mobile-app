import add from 'date-fns/add';
import getUnixTime from 'date-fns/getUnixTime';
import setHours from 'date-fns/setHours';
import setMinutes from 'date-fns/setMinutes';
import setSeconds from 'date-fns/setSeconds';
import startOfWeek from 'date-fns/startOfWeek';
import addWeeks from 'date-fns/addWeeks';

import type { ConversationStatus } from '@/types/common/ConversationStatus';
import type { Message } from '@/types/Message';

export type MoreActionKey =
  | 'resolve'
  | 'open'
  | 'snooze'
  | 'pending'
  | 'search'
  | 'mute'
  | 'unmute'
  | 'send_transcript'
  | 'delete';

export type SnoozeUntilOption = 'until_next_reply' | 'until_tomorrow' | 'until_next_week';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const canDeleteConversation = (role?: string | null): boolean => role === 'administrator';

export const findStartOfNextWeek = (currentDate: Date): Date => {
  const nextWeekStart = startOfWeek(addWeeks(currentDate, 1), { weekStartsOn: 1 });
  return nextWeekStart;
};

export const setHoursToNine = (date: Date): Date => setSeconds(setMinutes(setHours(date, 9), 0), 0);

export const snoozeUntilTimestamp = (
  option: SnoozeUntilOption,
  currentDate: Date = new Date(),
): number | null => {
  if (option === 'until_next_reply') return null;
  if (option === 'until_tomorrow') {
    return getUnixTime(setHoursToNine(add(currentDate, { days: 1 })));
  }
  return getUnixTime(setHoursToNine(findStartOfNextWeek(currentDate)));
};

export const conversationMoreActionKeys = ({
  status,
  muted,
  isAdmin,
}: {
  status?: ConversationStatus;
  muted?: boolean;
  isAdmin: boolean;
}): MoreActionKey[] => {
  const keys: MoreActionKey[] = [];
  const isOpen = status === 'open';
  const isPendingOrSnoozed = status === 'pending' || status === 'snoozed';

  keys.push(isOpen ? 'resolve' : 'open');

  if (!isPendingOrSnoozed) {
    keys.push('snooze', 'pending');
  }

  keys.push('search');
  keys.push(muted ? 'unmute' : 'mute');
  keys.push('send_transcript');

  if (isAdmin) keys.push('delete');

  return keys;
};

const attachmentName = (attachment: {
  fileName?: string;
  fallbackTitle?: string;
  dataUrl?: string;
}) => {
  if (attachment.fileName) return attachment.fileName;
  if (attachment.fallbackTitle) return attachment.fallbackTitle;
  const dataUrl = attachment.dataUrl || '';
  try {
    return decodeURIComponent(dataUrl.split('/').pop()?.split('?')[0] ?? '');
  } catch {
    return dataUrl.split('/').pop() ?? '';
  }
};

export const messageSearchText = (message: Message): string => {
  const attachments = message.attachments || [];
  return [message.content, message.transcribedText, ...attachments.map(attachmentName)]
    .filter(Boolean)
    .join(' ')
    .toLocaleLowerCase();
};

export const matchConversationMessages = (messages: Message[], query: string): Message[] => {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];
  return messages.filter(message => messageSearchText(message).includes(normalized));
};

export const isValidTranscriptEmail = (email: string): boolean => EMAIL_PATTERN.test(email.trim());
