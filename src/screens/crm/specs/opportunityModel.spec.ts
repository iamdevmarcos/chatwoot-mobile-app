import type { KanbanColumn } from '../crmTypes';
import {
  detailsChanged,
  outcomeColumns,
  presetScheduleDate,
  samePresetDay,
} from '../opportunityModel';

const column = (id: number, stageCategory: string): KanbanColumn => ({
  id,
  name: `Stage ${id}`,
  color: '#1F93FF',
  position: id,
  settings: { stageCategory },
  sourceSettings: {},
  leadsCount: 0,
});

const board = {
  columns: [
    column(1, 'default'),
    column(2, 'sales'),
    column(3, 'sales_lost'),
    column(4, 'sales_BR'),
  ],
};

describe('presetScheduleDate', () => {
  it('lands on the chosen day at 9:00', () => {
    const now = new Date(2026, 11, 19, 15, 42);
    const date = presetScheduleDate(now, 3);
    expect(date.getDate()).toBe(22);
    expect(date.getHours()).toBe(9);
    expect(date.getMinutes()).toBe(0);
  });

  it('rolls over the month', () => {
    const date = presetScheduleDate(new Date(2026, 11, 30, 10), 7);
    expect(date.getFullYear()).toBe(2027);
    expect(date.getMonth()).toBe(0);
    expect(date.getDate()).toBe(6);
  });

  it('matches only the preset it came from', () => {
    const now = new Date(2026, 11, 19, 15, 42);
    const date = presetScheduleDate(now, 7);
    expect(samePresetDay(date, now, 7)).toBe(true);
    expect(samePresetDay(date, now, 1)).toBe(false);
  });
});

describe('outcomeColumns', () => {
  it('returns every sale stage for won', () => {
    expect(outcomeColumns(board, 'won').map(item => item.id)).toEqual([2, 4]);
  });

  it('returns the lost stages for lost', () => {
    expect(outcomeColumns(board, 'lost').map(item => item.id)).toEqual([3]);
  });

  it('returns nothing without a board', () => {
    expect(outcomeColumns(null, 'won')).toEqual([]);
  });
});

describe('detailsChanged', () => {
  const saved = { title: 'Plano anual', product: 'Pro', service: '', value: 1200 };

  it('ignores surrounding spaces', () => {
    expect(detailsChanged(saved, { ...saved, title: ' Plano anual ' })).toBe(false);
  });

  it('detects a new value', () => {
    expect(detailsChanged(saved, { ...saved, value: 1500 })).toBe(true);
  });
});
