import { boundedRangeIssue, dateFromIsoDay, isoDayFromDate, scheduleWindow } from './crmModel';
import type { ScheduledActionItem } from './crmTypes';

export type ScheduleTab = 'all' | 'pending' | 'overdue' | 'failed';

export type ScheduleWindow = { start_at: string; end_at: string };

/**
 * Inclusive calendar distance the picker allows.
 * The API rejects a window longer than 62 days. The query end is the next
 * midnight, so 61 days between the two dates is a 62-day range.
 */
export const SCHEDULE_RANGE_SPAN = 61;

const DAY_MS = 86_400_000;
const PAGE_SIZE = '200';

const withSearch = (params: Record<string, string>, search: string) => {
  const term = search.trim();
  if (term) params.search = term;
  return params;
};

export const scheduleSummaryParams = (window: ScheduleWindow, search: string) =>
  withSearch({ ...window, per_page: '1' }, search);

/**
 * Pending and overdue are split inside the selected period.
 * `overdue=true` on the API drops the dates and returns every late action,
 * which would make the tab counts disagree with the list on screen.
 */
export const scheduleListParams = (
  tab: ScheduleTab,
  window: ScheduleWindow,
  now: Date,
  search: string,
): Record<string, string> | null => {
  if (tab === 'all' || tab === 'failed') {
    const params: Record<string, string> = { ...window, per_page: PAGE_SIZE };
    if (tab === 'failed') params.status = 'failed';
    return withSearch(params, search);
  }
  const startMs = Date.parse(window.start_at);
  const endMs = Date.parse(window.end_at);
  if (tab === 'pending') {
    const start = Math.max(startMs, now.getTime());
    if (!(start < endMs)) return null;
    return withSearch(
      {
        start_at: new Date(start).toISOString(),
        end_at: window.end_at,
        status: 'pending',
        per_page: PAGE_SIZE,
      },
      search,
    );
  }
  const end = Math.min(endMs, now.getTime());
  if (!(startMs < end)) return null;
  return withSearch(
    {
      start_at: window.start_at,
      end_at: new Date(end).toISOString(),
      status: 'pending',
      per_page: PAGE_SIZE,
    },
    search,
  );
};

export const scheduleDefaultDays = (now: Date) => {
  const window = scheduleWindow(now);
  return {
    from: isoDayFromDate(new Date(window.start_at)),
    to: isoDayFromDate(new Date(window.end_at)),
  };
};

export const scheduleRangeWindow = (from: string, to: string): ScheduleWindow | null => {
  if (boundedRangeIssue(from, to, SCHEDULE_RANGE_SPAN)) return null;
  const start = dateFromIsoDay(from);
  const last = dateFromIsoDay(to);
  if (!start || !last) return null;
  const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
  return { start_at: start.toISOString(), end_at: end.toISOString() };
};

export const scheduleTabCounts = (summary: {
  total: number;
  pending: number;
  overdue: number;
  failed: number;
}) => ({
  all: summary.total,
  pending: Math.max(0, summary.pending - summary.overdue),
  overdue: summary.overdue,
  failed: summary.failed,
});

export const isScheduleOverdue = (
  action: Pick<ScheduledActionItem, 'status' | 'scheduledAt'>,
  now: Date,
) => {
  if (action.status !== 'pending') return false;
  const at = Date.parse(action.scheduledAt);
  return Number.isFinite(at) && at < now.getTime();
};

export const scheduleMatchesTab = (action: ScheduledActionItem, tab: ScheduleTab, now: Date) => {
  if (tab === 'pending') return action.status === 'pending' && !isScheduleOverdue(action, now);
  if (tab === 'overdue') return isScheduleOverdue(action, now);
  return true;
};

export const scheduleCanAct = (status: string) => status === 'pending' || status === 'failed';

export type ScheduleBadge =
  | 'completed'
  | 'pending'
  | 'overdue'
  | 'failed'
  | 'processing'
  | 'cancelled'
  | 'other';

export const scheduleBadgeKind = (action: ScheduledActionItem, now: Date): ScheduleBadge => {
  if (isScheduleOverdue(action, now)) return 'overdue';
  if (
    action.status === 'completed' ||
    action.status === 'pending' ||
    action.status === 'failed' ||
    action.status === 'processing' ||
    action.status === 'cancelled'
  ) {
    return action.status;
  }
  return 'other';
};

export const scheduleActionLabel = (action: ScheduledActionItem) =>
  action.customerMessage.trim() || action.privateNote.trim() || action.title.trim();

export const schedulePlace = (action: ScheduledActionItem) =>
  [action.stageName, action.inboxName].filter(Boolean).join(' · ');

export const scheduleClock = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const dayStart = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export const scheduleDayTitle = (
  at: number,
  now: Date,
  locale: string,
  labels: { today: string; yesterday: string },
) => {
  if (!Number.isFinite(at)) return '';
  const date = new Date(at);
  const diff = Math.round((dayStart(date) - dayStart(now)) / DAY_MS);
  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat(locale.replace('_', '-'), { month: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim();
  const stamp = `${day} ${month}`;
  if (diff === 0) return `${labels.today} · ${stamp}`;
  if (diff === -1) return `${labels.yesterday} · ${stamp}`;
  if (date.getFullYear() !== now.getFullYear()) return `${stamp} ${date.getFullYear()}`;
  return stamp;
};

export type ScheduleSection = {
  key: string;
  title: string;
  data: ScheduledActionItem[];
};

export const groupScheduledActions = (
  actions: ScheduledActionItem[],
  now: Date,
  locale: string,
  labels: { today: string; yesterday: string },
): ScheduleSection[] => {
  const sections: ScheduleSection[] = [];
  actions.forEach(action => {
    const date = new Date(action.scheduledAt);
    const valid = !Number.isNaN(date.getTime());
    const key = valid ? String(dayStart(date)) : 'unknown';
    const current = sections[sections.length - 1];
    if (current?.key === key) {
      current.data.push(action);
      return;
    }
    sections.push({
      key,
      title: valid ? scheduleDayTitle(date.getTime(), now, locale, labels) : '',
      data: [action],
    });
  });
  const today = dayStart(now);
  const upcoming: ScheduleSection[] = [];
  const past: ScheduleSection[] = [];
  sections.forEach(section => {
    const at = Number(section.key);
    if (!Number.isFinite(at) || at >= today) upcoming.push(section);
    else past.push(section);
  });
  past.reverse();
  return [...upcoming, ...past];
};
