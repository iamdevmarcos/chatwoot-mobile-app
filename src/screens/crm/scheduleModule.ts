import { boundedRangeIssue, dateFromIsoDay, isoDayFromDate } from './crmModel';
import { scheduleWindowIssue } from './opportunityModel';
import type {
  AppointmentReminderDraft,
  CrmOpportunity,
  ScheduleAppointment,
  ScheduleKindFilter,
  ScheduleMessage,
  ScheduleOpportunity,
  ScheduleQuery,
  ScheduleRecord,
  ScheduleStatusTab,
  ScheduleSummary,
} from './crmTypes';

export const SCHEDULE_RANGE_SPAN = 61;
export const LIST_PAGE_SIZE = '25';
export const CALENDAR_PAGE_SIZE = '200';
export const DEFAULT_REMINDER_MINUTES = 60;
export const REMINDER_PRESETS = [1440, 60, 5] as const;
export const LEAD_TIME_MINUTES = { days: 1440, hours: 60, minutes: 1 } as const;
export type LeadTimeUnit = keyof typeof LEAD_TIME_MINUTES;
export const APPOINTMENT_DURATION_MS = 3_600_000;
export const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const FRIDAY = 5;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const addMonths = (date: Date, months: number) =>
  new Date(date.getFullYear(), date.getMonth() + months, 1);

const startOfWeek = (date: Date) => addDays(startOfDay(date), -date.getDay());

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

export const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export const defaultScheduleQuery = (now: Date): ScheduleQuery => ({
  kind: 'all',
  period: 'this_month',
  month: monthKey(now),
  startDate: '',
  endDate: '',
  inboxId: '',
  assigneeId: '',
  status: '',
  search: '',
  tab: 'all',
});

export type SchedulePeriodRange = { overdue: true } | { overdue?: false; start: Date; end: Date };

export const schedulePeriodRange = (
  query: ScheduleQuery,
  now: Date,
): SchedulePeriodRange | null => {
  const today = startOfDay(now);
  if (query.period === 'overdue') return { overdue: true };
  if (query.period === 'custom') {
    if (boundedRangeIssue(query.startDate, query.endDate, SCHEDULE_RANGE_SPAN)) return null;
    const start = dateFromIsoDay(query.startDate);
    const last = dateFromIsoDay(query.endDate);
    if (!start || !last) return null;
    return { start, end: addDays(last, 1) };
  }
  if (query.period === 'tomorrow') return { start: today, end: addDays(today, 2) };
  if (query.period === 'this_week') {
    const start = startOfWeek(today);
    return { start, end: addDays(start, 7) };
  }
  if (query.period === 'friday') {
    return { start: today, end: addDays(today, ((FRIDAY - today.getDay() + 7) % 7) + 1) };
  }
  const start =
    query.period === 'month' && /^\d{4}-\d{2}$/.test(query.month)
      ? new Date(`${query.month}-01T00:00:00`)
      : startOfMonth(today);
  return { start, end: addMonths(start, 1) };
};

export const scheduleQueryParams = (
  query: ScheduleQuery,
  now: Date,
  page: number,
  perPage: string,
  skipSummary = false,
): Record<string, string> | null => {
  const range = schedulePeriodRange(query, now);
  if (!range) return null;
  const params: Record<string, string> = {
    page: String(page),
    per_page: perPage,
  };
  if (skipSummary) params.skip_summary = 'true';
  if (range.overdue) {
    params.overdue = 'true';
    params.status = 'pending';
  } else {
    params.start_at = range.start.toISOString();
    params.end_at = range.end.toISOString();
  }
  if (query.inboxId) params.inbox_id = query.inboxId;
  if (query.assigneeId) params.assignee_id = query.assigneeId;
  if (query.search.trim()) params.search = query.search.trim();
  if (!range.overdue && query.status) params.status = query.status;
  return params;
};

export const calendarScheduleQuery = (query: ScheduleQuery): ScheduleQuery => {
  if (query.period === 'this_month' || query.period === 'month' || query.period === 'overdue') {
    return query;
  }
  return { ...query, period: 'this_month' };
};

export const scheduleFilterCount = (query: ScheduleQuery) =>
  [query.inboxId, query.assigneeId, query.status].filter(Boolean).length;

export const shiftSchedulePeriod = (
  query: ScheduleQuery,
  now: Date,
  step: number,
): ScheduleQuery => {
  const range = schedulePeriodRange(query, now);
  if (!range || range.overdue) return query;
  if (query.period === 'this_month' || query.period === 'month') {
    const start = range.start;
    const next = addMonths(start, step);
    return { ...query, period: 'month', month: monthKey(next) };
  }
  const span = Math.max(1, Math.round((range.end.getTime() - range.start.getTime()) / DAY_MS));
  const start = addDays(range.start, span * step);
  const end = addDays(range.end, span * step - 1);
  return {
    ...query,
    period: 'custom',
    startDate: isoDayFromDate(start),
    endDate: isoDayFromDate(end),
  };
};

const monthYearLabel = (date: Date, locale: string) => {
  const label = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
  return label.charAt(0).toLocaleUpperCase(locale) + label.slice(1);
};

export const schedulePeriodLabel = (
  query: ScheduleQuery,
  now: Date,
  locale: string,
  view: string,
) => {
  const range = schedulePeriodRange(query, now);
  if (!range) return '';
  if (range.overdue) return 'overdue';
  if (view === 'calendar' && (query.period === 'this_month' || query.period === 'month')) {
    return monthYearLabel(range.start, locale);
  }
  if (query.period === 'this_month') return 'this_month';
  if (query.period === 'month') {
    return monthYearLabel(range.start, locale);
  }
  if (query.period === 'custom') {
    const from = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' }).format(
      range.start,
    );
    const to = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' }).format(
      addDays(range.end, -1),
    );
    return `${from} – ${to}`;
  }
  return query.period;
};

export const isAppointmentRecord = (record: ScheduleRecord): record is ScheduleAppointment =>
  record.kind === 'appointment';

export const isMessageRecord = (record: ScheduleRecord): record is ScheduleMessage =>
  record.kind === 'message';

export const scheduleRecordKey = (record: ScheduleRecord) =>
  `${record.kind === 'appointment' ? 'a' : 'm'}-${record.id}`;

export const isScheduleOverdue = (record: ScheduleRecord, now: Date) => {
  if (record.kind !== 'message' || record.status !== 'pending') return false;
  const at = Date.parse(record.scheduledAt);
  return Number.isFinite(at) && at < now.getTime();
};

export const scheduleMatchesTab = (record: ScheduleRecord, tab: ScheduleStatusTab, now: Date) => {
  if (tab === 'pending') return record.status === 'pending' && !isScheduleOverdue(record, now);
  if (tab === 'overdue') return isScheduleOverdue(record, now);
  if (tab === 'failed') return record.status === 'failed';
  return true;
};

export const scheduleTabCounts = (summary: ScheduleSummary) => ({
  all: summary.total,
  pending: Math.max(0, summary.pending - summary.overdue),
  overdue: summary.overdue,
  failed: summary.failed,
});

export type ScheduleBadge =
  | 'completed'
  | 'pending'
  | 'overdue'
  | 'failed'
  | 'processing'
  | 'cancelled'
  | 'other';

export const scheduleBadgeKind = (record: ScheduleRecord, now: Date): ScheduleBadge => {
  if (isScheduleOverdue(record, now)) return 'overdue';
  if (
    record.status === 'completed' ||
    record.status === 'pending' ||
    record.status === 'failed' ||
    record.status === 'processing' ||
    record.status === 'cancelled'
  ) {
    return record.status;
  }
  return 'other';
};

export const scheduleRecordTitle = (record: ScheduleRecord) => {
  if (record.kind === 'appointment') return record.name.trim();
  return (
    record.customerMessage.trim() ||
    record.privateNote.trim() ||
    record.appointmentName.trim() ||
    record.opportunity.title.trim()
  );
};

export const scheduleRecordPlace = (record: ScheduleRecord) =>
  [record.opportunity.inboxName, record.opportunity.boardName].filter(Boolean).join(' · ');

export const scheduleClock = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

export const scheduleTimeLabel = (record: ScheduleRecord) => {
  if (record.kind === 'message') return scheduleClock(record.scheduledAt);
  const start = scheduleClock(record.startsAt);
  if (!record.endsAt) return start;
  const end = scheduleClock(record.endsAt);
  const sameDay =
    new Date(record.startsAt).toDateString() === new Date(record.endsAt).toDateString();
  return sameDay ? `${start} – ${end}` : `${start} – ${scheduleClock(record.endsAt)}`;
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
  const weekday = new Intl.DateTimeFormat(locale.replace('_', '-'), { weekday: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim()
    .toUpperCase();
  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat(locale.replace('_', '-'), { month: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim()
    .toUpperCase();
  const stamp = `${day} ${month}`;
  if (diff === 0) return `${labels.today} · ${stamp}`;
  if (diff === -1) return `${labels.yesterday} · ${stamp}`;
  return `${weekday} · ${stamp}`;
};

export type ScheduleSection = {
  key: string;
  title: string;
  data: ScheduleRecord[];
};

export const groupScheduleRecords = (
  records: ScheduleRecord[],
  now: Date,
  locale: string,
  labels: { today: string; yesterday: string },
): ScheduleSection[] => {
  const sections: ScheduleSection[] = [];
  records.forEach(record => {
    const date = new Date(record.scheduledAt);
    const valid = !Number.isNaN(date.getTime());
    const key = valid ? String(dayStart(date)) : 'unknown';
    const current = sections[sections.length - 1];
    if (current?.key === key) {
      current.data.push(record);
      return;
    }
    sections.push({
      key,
      title: valid ? scheduleDayTitle(date.getTime(), now, locale, labels) : '',
      data: [record],
    });
  });
  return sections;
};

export type CalendarDay = {
  key: string;
  date: Date;
  inMonth: boolean;
  records: ScheduleRecord[];
};

export const calendarMonthDays = (anchor: Date, records: ScheduleRecord[]): CalendarDay[] => {
  const monthStart = startOfMonth(anchor);
  const gridStart = startOfWeek(monthStart);
  const byDay = new Map<string, ScheduleRecord[]>();
  records.forEach(record => {
    const key = isoDayFromDate(new Date(record.scheduledAt));
    const list = byDay.get(key) ?? [];
    list.push(record);
    byDay.set(key, list);
  });
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    const key = isoDayFromDate(date);
    return {
      key,
      date,
      inMonth: date.getMonth() === monthStart.getMonth(),
      records: byDay.get(key) ?? [],
    };
  });
};

export const calendarDotColor = (records: ScheduleRecord[], now: Date) => {
  if (!records.length) return '';
  if (records.some(record => isScheduleOverdue(record, now) || record.status === 'failed')) {
    return '#D97706';
  }
  if (records.some(record => record.status === 'pending')) return '#D97706';
  if (records.every(record => record.status === 'completed')) return '#176B34';
  return '#176B34';
};

export const weekdayLabels = (locale: string) => {
  const sunday = startOfWeek(new Date(2026, 11, 20));
  return Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale.replace('_', '-'), { weekday: 'short' })
      .format(addDays(sunday, index))
      .replace(/\./g, ''),
  );
};

export const recordsOnDay = (records: ScheduleRecord[], day: string) =>
  records.filter(record => isoDayFromDate(new Date(record.scheduledAt)) === day);

export const recordsInRange = (records: ScheduleRecord[], start: string, end: string) =>
  records.filter(record => {
    const day = isoDayFromDate(new Date(record.scheduledAt));
    return day >= start && day <= end;
  });

export const nextCalendarRange = (start: string, end: string, day: string) => {
  if (start !== end) return { start: day, end: day };
  if (day === start) return { start, end };
  return day < start ? { start: day, end: start } : { start, end: day };
};

export const calendarDayInView = (anchor: Date, selected: string, now: Date) => {
  const start = startOfMonth(anchor);
  const end = addMonths(start, 1);
  const current = dateFromIsoDay(selected);
  if (current && current.getTime() >= start.getTime() && current.getTime() < end.getTime()) {
    return selected;
  }
  const today = startOfDay(now);
  if (today.getTime() >= start.getTime() && today.getTime() < end.getTime()) {
    return isoDayFromDate(today);
  }
  return isoDayFromDate(start);
};

export const calendarRangeInView = (anchor: Date, start: string, end: string, now: Date) => {
  const monthStart = startOfMonth(anchor);
  const monthEnd = addMonths(monthStart, 1);
  const inMonth = (day: string) => {
    const date = dateFromIsoDay(day);
    return Boolean(
      date && date.getTime() >= monthStart.getTime() && date.getTime() < monthEnd.getTime(),
    );
  };
  if (inMonth(start) || inMonth(end)) {
    return start <= end ? { start, end } : { start: end, end: start };
  }
  const day = calendarDayInView(anchor, start, now);
  return { start: day, end: day };
};

export const appointmentStartFromDay = (day: string, now: Date) => {
  const date = dateFromIsoDay(day);
  if (!date) return defaultAppointmentStart(now);
  const start = defaultAppointmentStart(now);
  date.setHours(start.getHours(), start.getMinutes(), 0, 0);
  if (date.getTime() > now.getTime()) return date;
  if (isoDayFromDate(date) === isoDayFromDate(now)) {
    const soon = new Date(now);
    soon.setMinutes(Math.ceil((soon.getMinutes() + 1) / 15) * 15, 0, 0);
    if (isoDayFromDate(soon) === isoDayFromDate(now) && soon.getTime() > now.getTime()) {
      return soon;
    }
  }
  return defaultAppointmentStart(now);
};

export const scheduleOpportunityFromLead = (lead: CrmOpportunity): ScheduleOpportunity => ({
  id: lead.id,
  title: lead.title,
  contactName: lead.name,
  createdAt: lead.createdAt ?? '',
  inboxId: lead.inboxId,
  inboxName: lead.conversations[0]?.inboxName ?? '',
  boardId: lead.stage.boardId,
  boardName: lead.stage.boardName,
  stageId: lead.stage.id,
  stageName: lead.stage.name,
  assigneeId: 0,
  assigneeName: lead.assigneeName,
  labels: lead.labels,
});

export const scheduleCanEdit = (status: string) => status === 'pending' || status === 'failed';

export const appointmentCanEdit = (status: string) => status !== 'cancelled';

export const reminderAt = (startsAt: Date, minutesBefore: number) =>
  new Date(startsAt.getTime() - minutesBefore * MINUTE_MS);

export const reminderIsPast = (startsAt: Date, minutesBefore: number, now: Date) =>
  reminderAt(startsAt, minutesBefore).getTime() <= now.getTime();

export const leadTimeLabel = (minutes: number) => {
  if (minutes > 0 && minutes % 1440 === 0) return { unit: 'days' as const, count: minutes / 1440 };
  if (minutes > 0 && minutes % 60 === 0) return { unit: 'hours' as const, count: minutes / 60 };
  return { unit: 'minutes' as const, count: minutes };
};

export const leadTimeUnit = (minutes: number): LeadTimeUnit => {
  if (minutes > 0 && minutes % LEAD_TIME_MINUTES.days === 0) return 'days';
  if (minutes > 0 && minutes % LEAD_TIME_MINUTES.hours === 0) return 'hours';
  return 'minutes';
};

export const reminderStamp = (
  reminder: Pick<AppointmentReminderDraft, 'status' | 'scheduledAt' | 'minutesBefore'>,
  startsAt: Date,
) => {
  if (scheduleCanEdit(reminder.status)) return reminderAt(startsAt, reminder.minutesBefore);
  if (reminder.scheduledAt) return new Date(reminder.scheduledAt);
  return reminderAt(startsAt, reminder.minutesBefore);
};

export const reminderUsesTemplate = (reminder: Pick<AppointmentReminderDraft, 'templateParams'>) =>
  typeof reminder.templateParams.name === 'string' && Boolean(reminder.templateParams.name);

export const reminderWindowIssue = ({
  reminder,
  startsAt,
  whatsappCloud,
  windowExpiresAt,
  now,
}: {
  reminder: AppointmentReminderDraft;
  startsAt: Date;
  whatsappCloud: boolean;
  windowExpiresAt: string | null;
  now: Date;
}) => {
  if (!scheduleCanEdit(reminder.status)) return null;
  if (!reminder.customerMessage.trim() && !reminderUsesTemplate(reminder)) return null;
  return scheduleWindowIssue({
    whatsappCloud,
    message: reminder.customerMessage,
    usesTemplate: reminderUsesTemplate(reminder),
    scheduledAt: reminderAt(startsAt, reminder.minutesBefore),
    expiresAt: windowExpiresAt,
    now,
  });
};

export const defaultAppointmentStart = (now: Date) => {
  const date = new Date(now);
  date.setDate(date.getDate() + 1);
  date.setMinutes(Math.ceil(date.getMinutes() / 15) * 15, 0, 0);
  return date;
};

export const emptyReminder = (
  key: string,
  conversationDisplayId = 0,
): AppointmentReminderDraft => ({
  key,
  id: 0,
  status: 'pending',
  minutesBefore: DEFAULT_REMINDER_MINUTES,
  privateNote: '',
  customerMessage: '',
  templateParams: {},
  reopenConversation: true,
  conversationDisplayId,
  scheduledAt: '',
});

export const reminderHasContent = (reminder: AppointmentReminderDraft) =>
  Boolean(
    reminder.privateNote.trim() ||
      reminder.customerMessage.trim() ||
      (typeof reminder.templateParams.name === 'string' &&
        reminder.templateParams.name &&
        typeof reminder.templateParams.language === 'string' &&
        reminder.templateParams.language),
  );

export const appointmentDraftIssue = ({
  name,
  startsAt,
  endsAt,
  reminders,
  now,
  creating,
  conversations,
}: {
  name: string;
  startsAt: Date;
  endsAt: Date;
  reminders: AppointmentReminderDraft[];
  now: Date;
  creating: boolean;
  conversations?: number;
}): 'name' | 'end' | 'past' | 'reminder' | 'start' | 'conversation' | null => {
  if (!name.trim()) return 'name';
  if (!(endsAt.getTime() > startsAt.getTime())) return 'end';
  if (creating && startsAt.getTime() <= now.getTime()) return 'start';
  if (
    reminders.some(
      reminder =>
        scheduleCanEdit(reminder.status) &&
        (!reminderHasContent(reminder) || reminder.minutesBefore <= 0),
    )
  ) {
    return 'reminder';
  }
  if (
    (conversations ?? 0) > 0 &&
    reminders.some(reminder => scheduleCanEdit(reminder.status) && !reminder.conversationDisplayId)
  ) {
    return 'conversation';
  }
  if (
    reminders.some(
      reminder =>
        reminder.status === 'pending' && reminderIsPast(startsAt, reminder.minutesBefore, now),
    )
  ) {
    return 'past';
  }
  return null;
};

export const deviceTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const formatScheduleStamp = (value: string, locale: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale.replace('_', '-'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const formatScheduleDay = (value: Date, locale: string) =>
  new Intl.DateTimeFormat(locale.replace('_', '-'), {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(value);

export const kindEndpoint = (kind: ScheduleKindFilter) => {
  if (kind === 'messages') return 'kanban/scheduled_actions';
  if (kind === 'appointments') return 'kanban/appointments';
  return 'kanban/schedules';
};
