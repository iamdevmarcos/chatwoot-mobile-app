import { scheduleWindow } from '../crmModel';
import {
  groupScheduledActions,
  isScheduleOverdue,
  scheduleBadgeKind,
  scheduleClock,
  scheduleDayTitle,
  scheduleDefaultDays,
  scheduleListParams,
  scheduleMatchesTab,
  scheduleRangeWindow,
  scheduleSummaryParams,
  scheduleTabCounts,
  SCHEDULE_RANGE_SPAN,
} from '../scheduleBoard';
import type { ScheduledActionItem } from '../crmTypes';

const action = (overrides: Partial<ScheduledActionItem> = {}): ScheduledActionItem => ({
  id: 1,
  opportunityId: 9,
  status: 'pending',
  scheduledAt: '2026-12-20T15:00:00Z',
  privateNote: '',
  customerMessage: '',
  failureReason: '',
  contactName: 'Ana',
  title: 'Retorno',
  stageName: 'Negociação',
  inboxName: 'Loja',
  ...overrides,
});

const labels = { today: 'Hoje', yesterday: 'Ontem' };

describe('scheduled action board', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  const window = scheduleWindow(now);

  it('keeps tab counts inside one period, with overdue taken out of pending', () => {
    expect(scheduleTabCounts({ total: 4, pending: 2, overdue: 1, failed: 1 })).toEqual({
      all: 4,
      pending: 1,
      overdue: 1,
      failed: 1,
    });
  });

  it('asks the API for the open period, then splits pending from overdue', () => {
    expect(scheduleSummaryParams(window, ' ana ')).toMatchObject({
      start_at: window.start_at,
      end_at: window.end_at,
      per_page: '1',
      search: 'ana',
    });
    expect(scheduleListParams('all', window, now, '')).toMatchObject({
      start_at: window.start_at,
      end_at: window.end_at,
      per_page: '200',
    });
    expect(scheduleListParams('pending', window, now, '')).toMatchObject({
      start_at: now.toISOString(),
      end_at: window.end_at,
      status: 'pending',
    });
    expect(scheduleListParams('overdue', window, now, '')).toMatchObject({
      start_at: window.start_at,
      end_at: now.toISOString(),
      status: 'pending',
    });
    expect(scheduleListParams('failed', window, now, '')).toMatchObject({
      ...window,
      status: 'failed',
    });
  });

  it('skips a tab when the selected period has none of those actions', () => {
    const past = { start_at: '2026-12-01T00:00:00.000Z', end_at: '2026-12-10T00:00:00.000Z' };
    const future = { start_at: '2026-12-21T00:00:00.000Z', end_at: '2026-12-28T00:00:00.000Z' };
    expect(scheduleListParams('pending', past, now, '')).toBeNull();
    expect(scheduleListParams('overdue', past, now, '')).toMatchObject({
      start_at: past.start_at,
      end_at: past.end_at,
    });
    expect(scheduleListParams('overdue', future, now, '')).toBeNull();
    expect(scheduleListParams('pending', future, now, 'ana')).toMatchObject({
      start_at: future.start_at,
      search: 'ana',
    });
  });

  it('marks a pending action late only after its time, and keeps that split in the tabs', () => {
    const late = action({ scheduledAt: '2026-12-20T11:00:00.000Z' });
    const upcoming = action({ id: 2, scheduledAt: '2026-12-20T18:00:00.000Z' });
    const failed = action({ id: 3, status: 'failed', scheduledAt: '2026-12-19T11:00:00.000Z' });
    expect(isScheduleOverdue(late, now)).toBe(true);
    expect(isScheduleOverdue(failed, now)).toBe(false);
    expect(scheduleBadgeKind(late, now)).toBe('overdue');
    expect(scheduleBadgeKind(upcoming, now)).toBe('pending');
    expect(scheduleBadgeKind(failed, now)).toBe('failed');
    expect(scheduleMatchesTab(late, 'pending', now)).toBe(false);
    expect(scheduleMatchesTab(late, 'overdue', now)).toBe(true);
    expect(scheduleMatchesTab(failed, 'all', now)).toBe(true);
  });

  it('groups a day under hoje or ontem and keeps the clock local', () => {
    const today = new Date(2026, 11, 20, 15, 0, 0);
    const morning = new Date(2026, 11, 20, 9, 5, 0);
    const yesterday = new Date(2026, 11, 19, 18, 0, 0);
    expect(scheduleClock(morning.toISOString())).toBe('09:05');
    expect(scheduleDayTitle(morning.getTime(), today, 'pt-BR', labels)).toMatch(/^Hoje · 20 /);
    expect(scheduleDayTitle(yesterday.getTime(), today, 'pt-BR', labels)).toMatch(/^Ontem · 19 /);
    const sections = groupScheduledActions(
      [
        action({ id: 1, scheduledAt: morning.toISOString() }),
        action({ id: 2, scheduledAt: new Date(2026, 11, 20, 14, 0, 0).toISOString() }),
        action({ id: 3, scheduledAt: yesterday.toISOString() }),
      ],
      today,
      'pt-BR',
      labels,
    );
    expect(sections.map(section => section.data.map(item => item.id))).toEqual([[1, 2], [3]]);
    const chronological = groupScheduledActions(
      [
        action({ id: 3, scheduledAt: yesterday.toISOString() }),
        action({ id: 1, scheduledAt: morning.toISOString() }),
        action({ id: 4, scheduledAt: new Date(2026, 11, 21, 9, 0, 0).toISOString() }),
      ],
      today,
      'pt-BR',
      labels,
    );
    expect(chronological.map(section => section.data.map(item => item.id))).toEqual([
      [1],
      [4],
      [3],
    ]);
    expect(chronological[0]?.title.startsWith('Hoje')).toBe(true);
  });

  it('accepts a custom period only inside the API limit of 62 days', () => {
    const open = scheduleRangeWindow('2026-12-01', '2026-12-20');
    expect(open).not.toBeNull();
    expect(scheduleRangeWindow('2026-12-20', '2026-12-01')).toBeNull();
    expect(scheduleRangeWindow('2026-01-01', '2026-03-03')).not.toBeNull();
    expect(scheduleRangeWindow('2026-01-01', '2026-03-04')).toBeNull();
    expect(SCHEDULE_RANGE_SPAN).toBe(61);
    const days = scheduleDefaultDays(now);
    expect(days.from <= days.to).toBe(true);
  });
});
