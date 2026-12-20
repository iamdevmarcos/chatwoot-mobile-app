import axios, { AxiosError } from 'axios';

import { apiService } from '@/services/APIService';

import {
  fetchColumnCounts,
  fetchCrmDashboard,
  fetchOpportunity,
  fetchOpportunityPage,
  fetchScheduledActions,
  fetchSchedules,
  moveOpportunity,
  updateOpportunityDetails,
} from '../crmService';

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

describe('crmService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('loads the dashboard from the account kanban endpoint', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        data: {
          period: { start: '2026-12-01', end: '2026-12-07' },
          inboxes: [{ id: 4, name: 'Loja', total: 2, stages: [] }],
          new_opportunities: [],
        },
      },
    });

    const dashboard = await fetchCrmDashboard();
    expect(apiService.get).toHaveBeenCalledWith(
      'kanban/dashboard',
      expect.objectContaining({ silent: true }),
    );
    expect(dashboard.inboxes[0].name).toBe('Loja');
  });

  it('surfaces the server message when the dashboard fails', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce({
      response: { data: { error: 'Kanban indisponível' } },
    });
    await expect(fetchCrmDashboard()).rejects.toThrow('Kanban indisponível');
  });

  it('moves an opportunity with the loss payload', async () => {
    (apiService.patch as jest.Mock).mockResolvedValueOnce({
      data: {
        data: {
          id: 9,
          name: 'Ana',
          status: 'lost',
          kanban_info: { column_id: 6, column_name: 'Perdida', board_id: 1, board_name: 'Funil' },
        },
      },
    });

    const moved = await moveOpportunity(9, 6, { lost: { reason: 'price', notes: 'caro' } });
    expect(apiService.patch).toHaveBeenCalledWith(
      'kanban/opportunities/9/move_to_column',
      { column_id: 6, lost: { reason: 'price', notes: 'caro' } },
      expect.objectContaining({ silent: true }),
    );
    expect(moved.stage.name).toBe('Perdida');
    expect(moved.status).toBe('lost');
  });

  it('saves product, service and value without the contact', async () => {
    (apiService.patch as jest.Mock).mockResolvedValueOnce({
      data: {
        data: {
          id: 8,
          product: 'CG 160',
          service: 'Revisão',
          value: 1500.5,
          assignee: { id: 4, name: 'Lia' },
          kanban_info: { column_id: 2, column_name: 'Novo', board_id: 1, board_name: 'Funil' },
        },
      },
    });

    const saved = await updateOpportunityDetails(8, {
      product: ' CG 160 ',
      service: 'Revisão',
      value: 1500.5,
    });
    expect(apiService.patch).toHaveBeenCalledWith(
      'kanban/opportunities/8',
      {
        sales_opportunity: { product: 'CG 160', service: 'Revisão', value: 1500.5 },
      },
      expect.objectContaining({ silent: true }),
    );
    expect(saved.product).toBe('CG 160');
    expect(saved.assigneeName).toBe('Lia');
  });

  it('uses the fallback when an opportunity cannot be saved', async () => {
    (apiService.patch as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await expect(
      updateOpportunityDetails(8, { product: 'CG', service: '', value: null }),
    ).rejects.toThrow('CRM.SAVE_ERROR');
  });

  it('uses the fallback when an opportunity cannot be loaded', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await expect(fetchOpportunity(3)).rejects.toThrow('CRM.LOAD_ERROR');
  });

  it('sends the abort signal and keeps the column count', async () => {
    const signal = new AbortController().signal;
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: { data: [], meta: { count: 4, currentPage: 1, totalPages: 1 } },
    });

    const counts = await fetchColumnCounts(
      [8],
      { boardId: 1, search: 'ana', sort: 'newest', range: 'all' },
      signal,
    );

    expect(counts).toEqual({ 8: 4 });
    expect(apiService.get).toHaveBeenCalledWith(
      'kanban/opportunities',
      expect.objectContaining({
        signal,
        silent: true,
        params: expect.objectContaining({ q: 'ana', column_id: 8, per_page: 1 }),
      }),
    );
  });

  it('drops a canceled listing instead of showing a load error', async () => {
    const cancel = new axios.CanceledError('aborted');
    (apiService.get as jest.Mock).mockRejectedValueOnce(cancel);
    await expect(fetchOpportunityPage({ board_id: 1, page: 1 })).rejects.toBe(cancel);

    (apiService.get as jest.Mock).mockRejectedValueOnce(cancel);
    await expect(
      fetchColumnCounts([2], { boardId: 1, search: '', sort: 'newest', range: 'all' }),
    ).rejects.toBe(cancel);
  });

  it('says the phone is offline when the dashboard request never connects', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new AxiosError('Network Error'));
    await expect(fetchCrmDashboard()).rejects.toThrow('ERRORS.NETWORK');
  });

  it('loads scheduled actions for the current account', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        data: [
          {
            id: 3,
            sales_opportunity_id: 9,
            status: 'pending',
            scheduled_at: '2026-12-20T12:00:00Z',
            opportunity: { id: 9, contact_name: 'Ana', title: 'Retorno' },
          },
        ],
        meta: { summary: { total: 4, pending: 2, overdue: 1, failed: 1 } },
      },
    });

    const page = await fetchScheduledActions({ overdue: 'true', per_page: '3' }, 7);
    expect(apiService.get).toHaveBeenCalledWith(
      'kanban/scheduled_actions',
      expect.objectContaining({
        silent: true,
        accountId: 7,
        params: { overdue: 'true', per_page: '3' },
      }),
    );
    expect(page.summary).toEqual({ total: 4, pending: 2, overdue: 1, failed: 1 });
    expect(page.actions[0]).toMatchObject({ id: 3, opportunityId: 9, contactName: 'Ana' });
  });

  it('loads the combined schedules endpoint', async () => {
    (apiService.get as jest.Mock).mockResolvedValueOnce({
      data: {
        data: [
          {
            kind: 'appointment',
            id: 8,
            sales_opportunity_id: 9,
            status: 'pending',
            starts_at: '2026-12-21T12:00:00Z',
            name: 'Visita',
            opportunity: { id: 9, contact_name: 'Ana' },
          },
        ],
        meta: { summary: { total: 1, pending: 1, overdue: 0, failed: 0 } },
      },
    });
    const page = await fetchSchedules('all', { page: '1', per_page: '25' });
    expect(apiService.get).toHaveBeenCalledWith(
      'kanban/schedules',
      expect.objectContaining({ params: { page: '1', per_page: '25' } }),
    );
    expect(page.records[0]).toMatchObject({ kind: 'appointment', name: 'Visita' });
  });

  it('surfaces a load error from the schedules endpoint', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await expect(fetchSchedules('messages', { page: '1' })).rejects.toThrow();
  });
});
