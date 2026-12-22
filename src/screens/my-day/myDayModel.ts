import { MESSAGE_STATUS, MESSAGE_TYPES } from '@/constants';
import type {
  CrmOpportunity,
  OpportunityConversation,
  ScheduleAppointment,
} from '@/screens/crm/crmTypes';
import type { Conversation, Message } from '@/types';
import { getLastMessage } from '@/utils/conversationUtils';

import type { MyDayGroup, MyDayItem, MyDayMarks, MyDayReason, SnoozeChoice } from './myDayTypes';

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const HOUR_MS = MINUTES_PER_HOUR * MS_PER_MINUTE;
const WINDOW_ALERT_MS = 2 * HOUR_MS;
const HANDLED_RETENTION_MS = 2 * HOURS_PER_DAY * HOUR_MS;
const EVENING_HOUR = 17;
const MORNING_HOUR = 9;

const REASON_ORDER: Record<MyDayReason, number> = { window: 0, waiting: 1, visit: 2 };

const UNDELIVERED: string[] = [
  MESSAGE_STATUS.FAILED,
  MESSAGE_STATUS.PROGRESS,
  MESSAGE_STATUS.SCHEDULED,
];

export const EMPTY_MARKS: MyDayMarks = { snoozed: {}, handled: {} };

export function primaryConversation(opportunity: CrmOpportunity): OpportunityConversation | null {
  return (
    opportunity.conversations.find(conversation => conversation.primary) ??
    opportunity.conversations[0] ??
    null
  );
}

function windowOpen(conversation: OpportunityConversation, now: Date) {
  if (!conversation.whatsappCloud) return true;
  return Date.parse(conversation.windowExpiresAt ?? '') > now.getTime();
}

function windowClosing(conversation: OpportunityConversation, now: Date) {
  if (!conversation.whatsappCloud || !windowOpen(conversation, now)) return false;
  return Date.parse(conversation.windowExpiresAt ?? '') - now.getTime() <= WINDOW_ALERT_MS;
}

function isActive(opportunity: CrmOpportunity) {
  return opportunity.status === 'open' && !opportunity.archivedAt && !opportunity.contactDeleted;
}

function customerOf(opportunity: CrmOpportunity) {
  return {
    name: opportunity.name.trim() || opportunity.title.trim(),
    subject: opportunity.product.trim() || opportunity.service.trim(),
  };
}

function inboxOf({ inboxId, inboxName }: OpportunityConversation) {
  return { inboxId, inboxName };
}

function conversationItem(
  opportunity: CrmOpportunity,
  handled: MyDayMarks['handled'],
  now: Date,
): MyDayItem | null {
  const conversation = primaryConversation(opportunity);
  if (!conversation?.displayId || conversation.status !== 'open') return null;

  const since = conversation.awaitingReplySince;
  const expiresAt = conversation.windowExpiresAt;
  const conversationId = conversation.displayId;
  const waitingSignature = `waiting:${conversationId}:${since}`;
  const windowSignature = `window:${conversationId}:${expiresAt}`;
  const waiting = Boolean(since) && !handled[waitingSignature];
  const closing = windowClosing(conversation, now) && !handled[windowSignature];
  const at = closing ? expiresAt : since;
  if ((!waiting && !closing) || !at) return null;

  return {
    ...customerOf(opportunity),
    conversationId,
    conversation: null,
    ...inboxOf(conversation),
    reason: closing ? 'window' : 'waiting',
    action: waiting ? 'reply' : 'write',
    at,
    canSuggest: !waiting,
    signatures: [...(waiting ? [waitingSignature] : []), ...(closing ? [windowSignature] : [])],
  };
}

function visitItem(
  appointment: ScheduleAppointment,
  opportunity: CrmOpportunity | undefined,
  handled: MyDayMarks['handled'],
  now: Date,
): MyDayItem | null {
  if (!opportunity || !isActive(opportunity)) return null;
  const conversation = primaryConversation(opportunity);
  const signature = `visit:${appointment.id}:${appointment.startsAt}`;
  const upcoming = Date.parse(appointment.startsAt) > now.getTime();
  if (!conversation?.displayId || !upcoming || handled[signature]) return null;

  return {
    ...customerOf(opportunity),
    subject: appointment.name.trim() || customerOf(opportunity).subject,
    conversationId: conversation.displayId,
    conversation: null,
    ...inboxOf(conversation),
    reason: 'visit',
    action: 'confirm',
    at: appointment.startsAt,
    canSuggest: windowOpen(conversation, now),
    signatures: [signature],
  };
}

function awaitsReply(conversation: Conversation) {
  if (conversation.status !== 'open' || !conversation.waitingSince) return false;
  const last = getLastMessage(conversation);
  if (!last || last.messageType === MESSAGE_TYPES.ACTIVITY) return false;
  const answered =
    last.messageType === MESSAGE_TYPES.OUTGOING &&
    !last.private &&
    last.status !== MESSAGE_STATUS.FAILED;
  return !answered;
}

function unlinkedItem(
  conversation: Conversation,
  handled: MyDayMarks['handled'],
  now: Date,
): MyDayItem | null {
  if (!awaitsReply(conversation)) return null;
  const since = new Date(conversation.waitingSince * MS_PER_SECOND).toISOString();
  const signature = `waiting:${conversation.id}:${since}`;
  if (handled[signature]) return null;

  const expiresAt = (conversation.replyWindowExpiresAt ?? 0) * MS_PER_SECOND;
  const left = expiresAt - now.getTime();
  const closing = left > 0 && left <= WINDOW_ALERT_MS;
  return {
    name: conversation.meta.sender?.name?.trim() ?? '',
    subject: '',
    conversationId: conversation.id,
    conversation,
    inboxId: conversation.inboxId,
    inboxName: '',
    reason: closing ? 'window' : 'waiting',
    action: 'reply',
    at: closing ? new Date(expiresAt).toISOString() : since,
    canSuggest: false,
    signatures: [signature],
  };
}

function byUrgency(left: MyDayItem, right: MyDayItem) {
  return (
    REASON_ORDER[left.reason] - REASON_ORDER[right.reason] ||
    Date.parse(left.at) - Date.parse(right.at)
  );
}

export function buildMyDay(
  source: {
    opportunities: CrmOpportunity[];
    appointments: ScheduleAppointment[];
    conversations: Conversation[];
  },
  marks: MyDayMarks,
  now: Date,
): MyDayItem[] {
  const opportunities = new Map(source.opportunities.map(item => [item.id, item]));
  const loaded = new Map(source.conversations.map(item => [item.id, item]));
  const active = source.opportunities.filter(isActive);
  const linked = new Set(active.map(item => primaryConversation(item)?.displayId));
  const candidates = [
    ...active.map(opportunity => conversationItem(opportunity, marks.handled, now)),
    ...source.appointments
      .filter(appointment => appointment.status === 'pending')
      .map(appointment =>
        visitItem(appointment, opportunities.get(appointment.opportunityId), marks.handled, now),
      ),
    ...source.conversations
      .filter(conversation => !linked.has(conversation.id))
      .map(conversation => unlinkedItem(conversation, marks.handled, now)),
  ]
    .filter((item): item is MyDayItem => item !== null)
    .map(item => ({ ...item, conversation: loaded.get(item.conversationId) ?? null }))
    .filter(item => !((marks.snoozed[item.conversationId] ?? 0) > now.getTime()))
    .sort(byUrgency);

  const seen = new Set<number>();
  return candidates.filter(item => {
    if (seen.has(item.conversationId)) return false;
    seen.add(item.conversationId);
    return true;
  });
}

export function groupByReason(items: MyDayItem[]): MyDayGroup[] {
  const reasons = [...new Set(items.map(item => item.reason))];
  return reasons.map(reason => ({ reason, items: items.filter(item => item.reason === reason) }));
}

export function markHandled(marks: MyDayMarks, item: MyDayItem, now: Date): MyDayMarks {
  const signed = Object.fromEntries(
    item.signatures.map(signature => [signature, now.getTime()] as const),
  );
  return { ...marks, handled: { ...marks.handled, ...signed } };
}

export function snoozeUntil(choice: SnoozeChoice, now: Date): Date {
  if (choice === 'hour') return new Date(now.getTime() + HOUR_MS);
  const until = new Date(now);
  if (choice === 'evening') {
    until.setHours(EVENING_HOUR, 0, 0, 0);
    return until;
  }
  until.setDate(until.getDate() + 1);
  until.setHours(MORNING_HOUR, 0, 0, 0);
  return until;
}

export function snoozeChoices(now: Date): SnoozeChoice[] {
  const eveningIsLater = snoozeUntil('evening', now) > snoozeUntil('hour', now);
  return eveningIsLater ? ['hour', 'evening', 'tomorrow'] : ['hour', 'tomorrow'];
}

export function markSnoozed(marks: MyDayMarks, conversationId: number, until: Date): MyDayMarks {
  return { ...marks, snoozed: { ...marks.snoozed, [conversationId]: until.getTime() } };
}

export function pruneMarks(marks: MyDayMarks, now: Date): MyDayMarks {
  const keep = (entries: Record<string, number>, oldest: number) =>
    Object.fromEntries(Object.entries(entries).filter(([, at]) => at > oldest));
  return {
    snoozed: keep(marks.snoozed, now.getTime()),
    handled: keep(marks.handled, now.getTime() - HANDLED_RETENTION_MS),
  };
}

export function repliedSince(messages: Message[], openedAt: number): boolean {
  const openedAtSeconds = Math.floor(openedAt / MS_PER_SECOND);
  return messages.some(
    message =>
      message.messageType === MESSAGE_TYPES.OUTGOING &&
      !message.private &&
      !UNDELIVERED.includes(message.status) &&
      message.createdAt >= openedAtSeconds,
  );
}

export function elapsedParts(from: number, to: number) {
  const minutes = Math.max(0, Math.floor((to - from) / MS_PER_MINUTE));
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  return { days: Math.floor(hours / HOURS_PER_DAY), hours, minutes };
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? '';
}
