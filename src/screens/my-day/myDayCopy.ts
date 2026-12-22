import i18n from '@/i18n';
import { scheduleClock } from '@/screens/crm/scheduleBoard';

import { elapsedParts, firstName } from './myDayModel';
import type { MyDayAction, MyDayItem, MyDayReason, SnoozeChoice } from './myDayTypes';

const ACTION_KEYS: Record<MyDayAction, string> = {
  reply: 'MY_DAY.REPLY',
  write: 'MY_DAY.WRITE',
  confirm: 'MY_DAY.CONFIRM',
};

const REASON_KEYS: Record<MyDayReason, string> = {
  window: 'MY_DAY.GROUP_WINDOW',
  waiting: 'MY_DAY.GROUP_WAITING',
  visit: 'MY_DAY.GROUP_VISIT',
};

const SNOOZE_KEYS: Record<SnoozeChoice, string> = {
  hour: 'MY_DAY.SNOOZE_HOUR',
  evening: 'MY_DAY.SNOOZE_EVENING',
  tomorrow: 'MY_DAY.SNOOZE_TOMORROW',
};

function durationLabel(from: number, to: number) {
  const { days, hours, minutes } = elapsedParts(from, to);
  if (days > 0) return i18n.t('MY_DAY.DAYS', { count: days });
  if (hours > 0) return i18n.t('MY_DAY.HOURS', { count: hours });
  return i18n.t('MY_DAY.MINUTES', { count: Math.max(1, minutes) });
}

export function actionLabel(action: MyDayAction) {
  return i18n.t(ACTION_KEYS[action]);
}

export function reasonTitle(reason: MyDayReason) {
  return i18n.t(REASON_KEYS[reason]);
}

export function snoozeLabel(choice: SnoozeChoice) {
  return i18n.t(SNOOZE_KEYS[choice]);
}

export function reasonLabel(item: MyDayItem, now: Date) {
  const at = Date.parse(item.at);
  if (item.reason === 'visit') {
    return i18n.t('MY_DAY.VISIT_AT', { time: scheduleClock(item.at) });
  }
  if (item.reason === 'window') {
    return i18n.t('MY_DAY.WINDOW_IN', { time: durationLabel(now.getTime(), at) });
  }
  return i18n.t('MY_DAY.WAITING_FOR', { time: durationLabel(at, now.getTime()) });
}

export function suggestedMessage(item: MyDayItem) {
  if (!item.canSuggest || item.action === 'reply') return '';
  const name = firstName(item.name);
  const greeting = name ? i18n.t('MY_DAY.GREETING_NAME', { name }) : i18n.t('MY_DAY.GREETING');
  if (item.action === 'confirm') {
    return `${greeting} ${i18n.t('MY_DAY.CONFIRM_TEXT', { time: scheduleClock(item.at) })}`;
  }
  const body = item.subject
    ? i18n.t('MY_DAY.WRITE_TEXT_SUBJECT', { subject: item.subject })
    : i18n.t('MY_DAY.WRITE_TEXT');
  return `${greeting} ${body}`;
}
