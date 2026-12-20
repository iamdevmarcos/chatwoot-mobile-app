import { columnsPendingCount, planKanbanSearch } from '../kanbanSearch';

describe('kanban search', () => {
  it('waits to query a new term and clears at once', () => {
    expect(planKanbanSearch('  ana', '')).toEqual({ apply: true, term: 'ana', delay: 400 });
    expect(planKanbanSearch('', 'ana')).toEqual({ apply: true, term: '', delay: 0 });
  });

  it('does not query again when the trimmed term is already applied', () => {
    expect(planKanbanSearch('  ana  ', 'ana')).toEqual({ apply: false });
    expect(planKanbanSearch('', '')).toEqual({ apply: false });
  });

  it('skips the column whose count already came from the list', () => {
    expect(columnsPendingCount([2, 5, 8], 5)).toEqual([2, 8]);
  });

  it('keeps every column when the listed id is not on the board', () => {
    expect(columnsPendingCount([2, 5], 9)).toEqual([2, 5]);
    expect(columnsPendingCount([2], null)).toEqual([2]);
  });
});
