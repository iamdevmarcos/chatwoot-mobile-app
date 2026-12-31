import { MESSAGE_STATUS, MESSAGE_TYPES } from '@/constants';
import type { Message } from '@/types';
import { getGroupedMessages } from '@/utils/conversationUtils';
import type { MessageCalendar } from '@/utils/dateTimeUtils';
import { SECONDS_IN_MINUTE } from '@/utils/replyWindow';
import { messageSideChanged, sentBySamePerson } from '../message-item/messageBubbleLayout';

function shouldGroup(current: Message, next: Message): boolean {
  if (!current.id || !next.id) return false;
  if (next.status === MESSAGE_STATUS.FAILED || next.status === MESSAGE_STATUS.SCHEDULED) {
    return false;
  }
  if (current.messageType !== next.messageType || current.messageType === MESSAGE_TYPES.TEMPLATE) {
    return false;
  }
  return (
    (current.senderId ?? current.sender?.id) === (next.senderId ?? next.sender?.id) &&
    Math.floor(current.createdAt / SECONDS_IN_MINUTE) ===
      Math.floor(next.createdAt / SECONDS_IN_MINUTE)
  );
}

export function buildMessageList(messages: Message[], calendar: MessageCalendar) {
  const rows: (Message | { date: string })[] = [];
  for (const { data, date } of getGroupedMessages(messages, calendar)) {
    data.forEach((message, index) => {
      const above = data[index + 1];
      const below = data[index - 1];
      message.groupWithNext = !!above && shouldGroup(message, above);
      message.groupWithPrevious = below?.groupWithNext ?? false;
      message.sameSenderAsAbove = !!above && sentBySamePerson(message, above);
      message.sameSenderAsBelow = below?.sameSenderAsAbove ?? false;
      message.sideChangedFromAbove = messageSideChanged(message, above);
      rows.push(message);
    });
    rows.push({ date });
  }
  return rows;
}
