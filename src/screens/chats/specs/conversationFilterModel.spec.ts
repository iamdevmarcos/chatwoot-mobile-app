import {
  activeFilterChips,
  buildConversationListQuery,
  channelSummary,
  FILTER_STATUS_OPTIONS,
  presentedFilterChips,
  refineSummary,
} from '../conversationFilterModel';
import { shouldFallbackToGlobalSearch } from '../conversationListSearch';
import { sortApiFromSelection, toggleSortDirection } from '@/store/conversation/conversationSort';

const channels = [{ id: '4', name: 'Auth cria.chat', mark: 'phone' as const }];
const labels = [{ id: 'cliente', name: 'cliente', color: '#3DDC4A' }];

describe('conversation filter model', () => {
  it('lists open and all before the other statuses', () => {
    expect(FILTER_STATUS_OPTIONS.map(option => option.id).slice(0, 2)).toEqual(['open', 'all']);
  });

  it('shows the current status and sort as removable chips', () => {
    expect(
      activeFilterChips({
        status: 'open',
        sortBy: 'latest',
        view: { kind: 'conversations', id: 'all' },
        channels,
        labels,
      }),
    ).toEqual([
      { id: 'status', label: 'Abertas' },
      { id: 'sort', label: 'Última atividade', direction: 'desc' },
    ]);
  });

  it('hides the status chip when every status is included and adds the view chip', () => {
    expect(
      activeFilterChips({
        status: 'all',
        sortBy: 'created_at_asc',
        view: { kind: 'channel', id: '4' },
        channels,
        labels,
      }).map(chip => chip.id),
    ).toEqual(['sort', 'channel']);
  });

  it('maps sort field and direction onto the API value', () => {
    expect(sortApiFromSelection('waiting', 'asc')).toBe('waiting_since_asc');
    expect(sortApiFromSelection('activity', 'desc')).toBe('latest');
    expect(toggleSortDirection('latest')).toBe('last_activity_at_asc');
    expect(toggleSortDirection('priority_desc')).toBe('priority_asc');
  });

  it('hides every chip until the person applies a filter', () => {
    const chips = activeFilterChips({
      status: 'open',
      sortBy: 'latest',
      view: { kind: 'conversations', id: 'all' },
      channels,
      labels,
    });

    expect(presentedFilterChips(chips, false)).toEqual([]);
    expect(presentedFilterChips(chips, true)).toEqual(chips);
  });

  it('keeps status, sort, assignee and view in the same request', () => {
    expect(
      buildConversationListQuery({
        status: 'resolved',
        sortBy: 'priority_asc',
        assigneeType: 'me',
        view: { kind: 'label', id: 'cliente' },
        page: 2,
      }),
    ).toEqual({
      status: 'resolved',
      assigneeType: 'me',
      page: 2,
      sortBy: 'priority_asc',
      inboxId: 0,
      labels: ['cliente'],
      conversationType: undefined,
    });

    expect(
      buildConversationListQuery({
        status: 'pending',
        sortBy: 'waiting_since_desc',
        assigneeType: 'unassigned',
        view: { kind: 'channel', id: '4' },
        page: 1,
      }),
    ).toEqual({
      status: 'pending',
      assigneeType: 'unassigned',
      page: 1,
      sortBy: 'waiting_since_desc',
      inboxId: 4,
      labels: undefined,
      conversationType: undefined,
    });

    expect(
      buildConversationListQuery({
        status: 'all',
        sortBy: 'latest',
        assigneeType: 'all',
        view: { kind: 'conversations', id: 'unattended' },
        page: 3,
      }),
    ).toMatchObject({
      status: 'all',
      sortBy: 'latest',
      assigneeType: 'all',
      inboxId: 0,
      conversationType: 'unattended',
    });
  });

  it('falls back to a global search only when the channel has no hits', () => {
    expect(shouldFallbackToGlobalSearch(4, [0, 0, 0])).toBe(true);
    expect(shouldFallbackToGlobalSearch(4, [0, 1, 0])).toBe(false);
    expect(shouldFallbackToGlobalSearch(null, [0, 0, 0])).toBe(false);
    expect(shouldFallbackToGlobalSearch(0, [0, 0, 0])).toBe(false);
  });

  it('keeps the label color on the chip', () => {
    expect(
      activeFilterChips({
        status: 'all',
        sortBy: 'latest',
        view: { kind: 'label', id: 'cliente' },
        channels,
        labels,
      }).find(chip => chip.id === 'label'),
    ).toMatchObject({ label: 'cliente', dot: '#3DDC4A' });
  });

  it('summarizes channel and label refinement', () => {
    expect(channelSummary({ kind: 'channel', id: '4' }, channels)).toBe('Auth cria.chat');
    expect(channelSummary({ kind: 'conversations', id: 'all' }, channels)).toBe('Todos');
    expect(refineSummary({ kind: 'label', id: 'cliente' }, labels)).toBe('cliente');
    expect(refineSummary({ kind: 'conversations', id: 'unattended' }, labels)).toBe(
      'Não atendidas',
    );
    expect(refineSummary({ kind: 'conversations', id: 'all' }, labels)).toBe('Etiqueta');
  });
});
