import { apiService } from '@/services/APIService';

import { fetchCrmDashboard, fetchOpportunity, moveOpportunity } from '../crmService';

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

  it('uses the fallback when an opportunity cannot be loaded', async () => {
    (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('offline'));
    await expect(fetchOpportunity(3)).rejects.toThrow('CRM.LOAD_ERROR');
  });
});
