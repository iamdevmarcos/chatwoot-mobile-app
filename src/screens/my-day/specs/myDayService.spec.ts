import { AxiosError, type AxiosResponse } from 'axios';

import { fetchOpportunity, fetchOpportunityPage, fetchSchedules } from '@/screens/crm/crmService';
import { apiService } from '@/services/APIService';

import { fetchMyDay } from '../myDayService';
import { appointment, conversation, hoursFromNow, NOW, opportunity } from './fixtures';

jest.mock('@/screens/crm/crmService', () => ({
  fetchOpportunity: jest.fn(),
  fetchOpportunityPage: jest.fn(),
  fetchSchedules: jest.fn(),
}));
jest.mock('@/services/APIService', () => ({ apiService: { get: jest.fn() } }));
jest.mock('@/utils/camelCaseKeys', () => ({
  transformConversation: (value: unknown) => value,
  transformConversationListMeta: (value: unknown) => value,
}));

const conversationPage = (ids: number[], mineCount = ids.length) =>
  ({
    data: { data: { payload: ids.map(id => conversation(id)), meta: { mineCount } } },
  }) as AxiosResponse;

const USER_ID = 7;

describe('fetchMyDay', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(apiService.get).mockResolvedValue(conversationPage([]));
    jest.mocked(fetchOpportunityPage).mockResolvedValue({
      opportunities: [opportunity(1)],
      page: 1,
      totalPages: 1,
      count: 1,
    });
  });

  it('loads my open conversations and only the visits that are missing', async () => {
    jest.mocked(fetchSchedules).mockResolvedValue({
      records: [appointment(8, 1, hoursFromNow(1)), appointment(9, 2, hoursFromNow(2))],
      summary: { total: 2, pending: 2, overdue: 0, failed: 0 },
      nextPage: null,
      filters: null,
    });
    jest.mocked(fetchOpportunity).mockResolvedValue(opportunity(2));

    const source = await fetchMyDay(USER_ID, NOW);

    expect(fetchOpportunityPage).toHaveBeenCalledWith(
      expect.objectContaining({ conversation_assignee_id: USER_ID, conversation_status: 'open' }),
    );
    expect(jest.mocked(fetchOpportunity).mock.calls.map(([id]) => id)).toEqual([2]);
    expect(source.opportunities.map(item => item.id)).toEqual([1, 2]);
  });

  it('keeps the queue when the visits fail', async () => {
    jest.mocked(fetchSchedules).mockRejectedValue(new Error('down'));
    const source = await fetchMyDay(USER_ID, NOW);
    expect(source.opportunities).toHaveLength(1);
    expect(source.appointments).toEqual([]);
  });

  it('loads every page of my unattended conversations', async () => {
    jest
      .mocked(apiService.get)
      .mockResolvedValueOnce(conversationPage([1, 2], 3))
      .mockResolvedValueOnce(conversationPage([3], 3));
    const source = await fetchMyDay(USER_ID, NOW);
    expect(source.conversations.map(item => item.id)).toEqual([1, 2, 3]);
    expect(source.incomplete).toBe(false);
    expect(jest.mocked(apiService.get).mock.calls.map(([, config]) => config?.params)).toEqual([
      expect.objectContaining({ assignee_type: 'me', conversation_type: 'unattended', page: 1 }),
      expect.objectContaining({ page: 2 }),
    ]);
  });

  it('keeps the conversations when the CRM fails, warning unless it is turned off', async () => {
    jest.mocked(apiService.get).mockResolvedValue(conversationPage([1]));
    jest.mocked(fetchOpportunityPage).mockRejectedValue(new Error('down'));
    expect(await fetchMyDay(USER_ID, NOW)).toMatchObject({
      conversations: [{ id: 1 }],
      incomplete: true,
    });

    const forbidden = new AxiosError('forbidden', undefined, undefined, undefined, {
      status: 403,
    } as AxiosResponse);
    jest.mocked(fetchOpportunityPage).mockRejectedValue(new Error('CRM off', { cause: forbidden }));
    expect((await fetchMyDay(USER_ID, NOW)).incomplete).toBe(false);
  });

  it('fails when neither source loads', async () => {
    jest.mocked(fetchOpportunityPage).mockRejectedValue(new Error('CRM down'));
    jest.mocked(apiService.get).mockRejectedValue(new Error('offline'));
    await expect(fetchMyDay(USER_ID, NOW)).rejects.toThrow('offline');
  });
});
