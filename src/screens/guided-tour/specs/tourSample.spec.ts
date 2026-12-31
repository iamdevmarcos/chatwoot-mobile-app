import en from '@/i18n/en.json';
import ptBR from '@/i18n/pt_BR.json';

import {
  isTourInbox,
  sampleBoard,
  sampleColumnPage,
  sampleConversations,
  sampleDashboard,
  sampleSchedule,
} from '../tourSample';

const NOW = new Date(2026, 11, 1, 10, 0, 0);

describe('tour sample data', () => {
  it('has the same texts in both languages', () => {
    expect(Object.keys(en.GUIDED_TOUR.SAMPLE)).toEqual(Object.keys(ptBR.GUIDED_TOUR.SAMPLE));
    const texts = JSON.stringify([
      sampleConversations(true),
      sampleDashboard(NOW),
      sampleSchedule(NOW),
      sampleBoard(),
      sampleColumnPage(true, NOW),
    ]);
    expect(texts).not.toMatch(/missing/i);
  });

  it('shows an unread and a resolved conversation, and assignees only to managers', () => {
    const rows = sampleConversations(true);
    expect(rows[0]).toMatchObject({ unread: true, hasStatusRing: true });
    expect(rows.some(row => row.resolved)).toBe(true);
    expect(rows.every(row => row.assigneeName)).toBe(true);
    expect(sampleConversations(false).every(row => row.assigneeName === null)).toBe(true);
  });

  it('fills the whole chart period even on the first day of the month', () => {
    const dashboard = sampleDashboard(NOW);
    expect(dashboard.newOpportunities).toHaveLength(30);
    expect(dashboard.newOpportunities[29].date).toBe(dashboard.period.end);
    const total = dashboard.newOpportunities.reduce((sum, day) => sum + day.count, 0);
    expect(total).toBe(dashboard.inboxes[0].total);
  });

  it('opens a kanban that belongs to the tour and to no real inbox', () => {
    const board = sampleBoard();
    const page = sampleColumnPage(true, NOW);
    expect(isTourInbox(board.inboxId)).toBe(true);
    expect(isTourInbox(1)).toBe(false);
    expect(page.opportunities).toHaveLength(board.columns[0].leadsCount);
    expect(page.opportunities[0].stage.id).toBe(board.columns[0].id);
  });
});
