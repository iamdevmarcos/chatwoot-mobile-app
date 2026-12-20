import {
  appointmentDraftIssue,
  appointmentStartFromDay,
  calendarDayInView,
  calendarMonthDays,
  calendarRangeInView,
  calendarScheduleQuery,
  defaultScheduleQuery,
  emptyReminder,
  groupScheduleRecords,
  isScheduleOverdue,
  nextCalendarRange,
  recordsInRange,
  scheduleFilterCount,
  scheduleMatchesTab,
  schedulePeriodLabel,
  schedulePeriodRange,
  scheduleQueryParams,
  scheduleTabCounts,
  shiftSchedulePeriod,
} from '../scheduleModule';
import type { ScheduleAppointment, ScheduleMessage, ScheduleOpportunity } from '../crmTypes';

const opportunity = (): ScheduleOpportunity => ({
  id: 9,
  title: 'Retorno',
  contactName: 'Ana',
  createdAt: '2026-12-01T12:00:00Z',
  inboxId: 3,
  inboxName: 'Loja',
  boardId: 4,
  boardName: 'Vendas',
  stageId: 5,
  stageName: 'Novo',
  assigneeId: 2,
  assigneeName: 'Rhavi',
  labels: [],
});

const message = (overrides: Partial<ScheduleMessage> = {}): ScheduleMessage => ({
  kind: 'message',
  id: 1,
  opportunityId: 9,
  status: 'pending',
  scheduledAt: '2026-12-20T15:00:00.000Z',
  privateNote: '',
  customerMessage: 'Oi',
  failureReason: '',
  reopenConversation: true,
  templateParams: {},
  executedAt: '',
  cancelledAt: '',
  createdByName: 'Marcos',
  conversationDisplayId: 11,
  appointmentId: 0,
  appointmentName: '',
  minutesBefore: 0,
  whatsappCloud: false,
  windowExpiresAt: null,
  inboxId: 3,
  opportunity: opportunity(),
  ...overrides,
});

const appointment = (overrides: Partial<ScheduleAppointment> = {}): ScheduleAppointment => ({
  kind: 'appointment',
  id: 8,
  opportunityId: 9,
  status: 'pending',
  scheduledAt: '2026-12-14T22:45:00.000Z',
  startsAt: '2026-12-14T22:45:00.000Z',
  endsAt: '2026-12-14T23:45:00.000Z',
  name: 'Visita',
  description: '',
  cancelledAt: '',
  createdByName: 'Marcos',
  reminders: [],
  opportunity: opportunity(),
  ...overrides,
});

describe('schedule module', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');

  it('builds this month bounds and query params for the combined list', () => {
    const query = defaultScheduleQuery(now);
    const range = schedulePeriodRange(query, now);
    expect(range && !range.overdue && range.start.getMonth()).toBe(11);
    expect(scheduleQueryParams(query, now, 1, '25')).toMatchObject({
      page: '1',
      per_page: '25',
    });
    expect(scheduleQueryParams({ ...query, tab: 'failed' }, now, 1, '25')?.status).toBeUndefined();
    expect(scheduleQueryParams({ ...query, status: 'failed' }, now, 1, '25')?.status).toBe(
      'failed',
    );
    expect(scheduleQueryParams({ ...query, period: 'overdue' }, now, 1, '25')).toMatchObject({
      overdue: 'true',
      status: 'pending',
    });
    const pending = scheduleQueryParams({ ...query, tab: 'pending' }, now, 1, '25');
    expect(pending?.status).toBeUndefined();
    expect(pending?.start_at).toBe(range && !range.overdue ? range.start.toISOString() : '');
    const overdue = scheduleQueryParams({ ...query, tab: 'overdue' }, now, 1, '25');
    expect(overdue?.status).toBeUndefined();
    expect(overdue?.end_at).toBe(range && !range.overdue ? range.end.toISOString() : '');
    expect(calendarScheduleQuery({ ...query, period: 'this_week' }).period).toBe('this_month');
  });

  it('rejects a custom period longer than the API window', () => {
    const query = {
      ...defaultScheduleQuery(now),
      period: 'custom' as const,
      startDate: '2026-01-01',
      endDate: '2026-03-04',
    };
    expect(schedulePeriodRange(query, now)).toBeNull();
    expect(scheduleQueryParams(query, now, 1, '25')).toBeNull();
  });

  it('shifts a month period and keeps overdue counts out of pending', () => {
    const next = shiftSchedulePeriod(defaultScheduleQuery(now), now, 1);
    expect(next).toMatchObject({ period: 'month', month: '2027-01' });
    expect(scheduleTabCounts({ total: 4, pending: 2, overdue: 1, failed: 1 })).toEqual({
      all: 4,
      pending: 1,
      overdue: 1,
      failed: 1,
    });
  });

  it('splits overdue messages from pending and groups the list by day', () => {
    const late = message({ scheduledAt: '2026-12-20T09:00:00.000Z' });
    const upcoming = message({ id: 2, scheduledAt: '2026-12-20T18:00:00.000Z' });
    expect(isScheduleOverdue(late, now)).toBe(true);
    expect(scheduleMatchesTab(late, 'pending', now)).toBe(false);
    expect(scheduleMatchesTab(late, 'overdue', now)).toBe(true);
    expect(scheduleMatchesTab(appointment(), 'overdue', now)).toBe(false);
    const earlier = appointment({ scheduledAt: '2026-12-14T22:45:00.000Z' });
    const sections = groupScheduleRecords([earlier, late, upcoming], now, 'pt-BR', {
      today: 'Hoje',
      yesterday: 'Ontem',
    });
    expect(sections[0].title).toMatch(/14/);
    expect(sections[1].title).toMatch(/^Hoje/);
    expect(calendarDayInView(new Date(2027, 0, 1), '2026-12-20', now)).toBe('2027-01-01');
  });

  it('builds a 42-day calendar and flags a past reminder', () => {
    const days = calendarMonthDays(now, [appointment(), message()]);
    expect(days).toHaveLength(42);
    expect(days.some(day => day.records.length > 0)).toBe(true);
    const reminder = emptyReminder('draft-1');
    expect(
      appointmentDraftIssue({
        name: 'Visita',
        startsAt: new Date('2026-12-20T13:00:00.000Z'),
        endsAt: new Date('2026-12-20T14:00:00.000Z'),
        reminders: [{ ...reminder, customerMessage: 'Oi', minutesBefore: 120 }],
        now,
        creating: true,
      }),
    ).toBe('past');
    expect(
      appointmentDraftIssue({
        name: '',
        startsAt: new Date('2026-12-21T13:00:00.000Z'),
        endsAt: new Date('2026-12-21T14:00:00.000Z'),
        reminders: [],
        now,
        creating: true,
      }),
    ).toBe('name');
    expect(
      appointmentDraftIssue({
        name: 'Visita',
        startsAt: new Date('2026-12-21T13:00:00.000Z'),
        endsAt: new Date('2026-12-21T14:00:00.000Z'),
        reminders: [{ ...reminder, customerMessage: 'Oi', minutesBefore: 0 }],
        now,
        creating: true,
      }),
    ).toBe('reminder');
    expect(
      appointmentDraftIssue({
        name: 'Visita',
        startsAt: new Date('2026-12-21T13:00:00.000Z'),
        endsAt: new Date('2026-12-21T14:00:00.000Z'),
        reminders: [{ ...reminder, templateParams: { name: 'boas_vindas' } }],
        now,
        creating: true,
      }),
    ).toBe('reminder');
  });

  it('keeps a same-day calendar start in the future', () => {
    const start = appointmentStartFromDay('2026-12-20', now);
    expect(start.getTime()).toBeGreaterThan(now.getTime());
    expect(start.getDate()).toBe(20);
  });

  it('capitalizes the calendar month and selects a start and end day', () => {
    const query = defaultScheduleQuery(now);
    expect(schedulePeriodLabel(query, now, 'pt-BR', 'calendar')).toMatch(/^Dezembro/);
    expect(scheduleFilterCount({ ...query, inboxId: '3', search: 'ana' })).toBe(1);
    expect(nextCalendarRange('2026-12-04', '2026-12-04', '2026-12-08')).toEqual({
      start: '2026-12-04',
      end: '2026-12-08',
    });
    expect(nextCalendarRange('2026-12-04', '2026-12-08', '2026-12-10')).toEqual({
      start: '2026-12-10',
      end: '2026-12-10',
    });
    expect(nextCalendarRange('2026-12-08', '2026-12-08', '2026-12-04')).toEqual({
      start: '2026-12-04',
      end: '2026-12-08',
    });
    expect(
      recordsInRange(
        [message(), message({ id: 2, scheduledAt: '2026-12-22T15:00:00.000Z' })],
        '2026-12-20',
        '2026-12-21',
      ),
    ).toHaveLength(1);
    expect(calendarRangeInView(new Date(2027, 0, 1), '2026-12-04', '2026-12-08', now)).toEqual({
      start: '2027-01-01',
      end: '2027-01-01',
    });
  });
});
