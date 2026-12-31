import {
  activeFilterCount,
  buildConversationListQuery,
  FILTER_STATUS_OPTIONS,
  filterSummary,
} from '../conversationFilterModel';
import { EMPTY_SCOPE } from '../conversationListFilters';
import { shouldFallbackToGlobalSearch } from '../conversationListSearch';
import { sortApiFromSelection } from '@/store/conversation/conversationSort';

describe('conversation filter model', () => {
  it('lists open and all before the other statuses', () => {
    expect(FILTER_STATUS_OPTIONS.map(option => option.id).slice(0, 2)).toEqual(['open', 'all']);
  });

  it('counts status and sort on the filter button', () => {
    expect(activeFilterCount({ status: 'open', unattended: false })).toBe(2);
    expect(activeFilterCount({ status: 'open', unattended: true })).toBe(3);
  });

  it('leaves status out of the count when every status is included', () => {
    expect(activeFilterCount({ status: 'all', unattended: false })).toBe(1);
  });

  it('summarizes what the list is showing', () => {
    expect(filterSummary({ status: 'all', sortBy: 'latest', unattended: false })).toEqual({
      text: 'Todas · Última atividade ↓',
      spoken: 'Todas, Última atividade, Recentes primeiro',
    });
    expect(
      filterSummary({ status: 'open', sortBy: 'waiting_since_asc', unattended: true }).text,
    ).toBe('Abertas · Não atendidas · Resposta pendente ↑');
  });

  it('skips a status it does not know', () => {
    expect(filterSummary({ status: 'other', sortBy: 'other', unattended: false }).text).toBe(
      'Última atividade ↓',
    );
  });

  it('maps sort field and direction onto the API value', () => {
    expect(sortApiFromSelection('waiting', 'asc')).toBe('waiting_since_asc');
    expect(sortApiFromSelection('activity', 'desc')).toBe('latest');
  });

  it('keeps status, sort, assignee, channel and labels in the same request', () => {
    expect(
      buildConversationListQuery({
        status: 'resolved',
        sortBy: 'priority_asc',
        assigneeType: 'me',
        scope: { channelId: '4', labelIds: ['cliente', 'lead'], unattended: false },
        page: 2,
      }),
    ).toEqual({
      status: 'resolved',
      assigneeType: 'me',
      page: 2,
      sortBy: 'priority_asc',
      inboxId: 4,
      labels: ['cliente', 'lead'],
      conversationType: undefined,
    });

    expect(
      buildConversationListQuery({
        status: 'pending',
        sortBy: 'waiting_since_desc',
        assigneeType: 'unassigned',
        scope: { ...EMPTY_SCOPE, channelId: '4' },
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
        scope: { ...EMPTY_SCOPE, unattended: true },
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
});
