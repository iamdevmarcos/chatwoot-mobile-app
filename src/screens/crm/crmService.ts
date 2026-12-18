import camelcaseKeys from 'camelcase-keys';

import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { readApiError } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type { LossReason, SaleFieldKey } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import i18n from '@/i18n';

import {
  leadQuery,
  normalizeBoard,
  normalizeDashboard,
  normalizeOpportunity,
  normalizeOpportunityPage,
  normalizeScheduledActions,
  parseOpportunityValue,
} from './crmModel';
import type {
  CreateOpportunityInput,
  CrmDashboard,
  CrmOpportunity,
  KanbanBoard,
  LeadRange,
  LeadSort,
  OpportunityPage,
  ScheduledActionsPage,
} from './crmTypes';

const quiet = { silent: true } as AccountScopedRequestConfig;

const camel = (value: unknown) =>
  value && typeof value === 'object'
    ? camelcaseKeys(value as Record<string, unknown>, { deep: true })
    : {};

const fail = (error: unknown, fallback: string): never => {
  throw new Error(readApiError(error, fallback));
};

export const fetchCrmDashboard = async (
  params?: Record<string, string | number>,
): Promise<CrmDashboard> => {
  try {
    const response = await apiService.get<{ data: unknown }>('kanban/dashboard', {
      ...quiet,
      params,
    });
    return normalizeDashboard(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const fetchInboxBoards = async (inboxId: number): Promise<KanbanBoard[]> => {
  try {
    const response = await apiService.get<{ data: unknown[] }>('kanban/boards', {
      ...quiet,
      params: { inbox_id: inboxId },
    });
    const boards = (response.data.data ?? []).map(board => normalizeBoard(camel(board)));
    return boards;
  } catch (error) {
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const fetchOpportunityPage = async (
  query: Record<string, string | number>,
): Promise<OpportunityPage> => {
  try {
    const response = await apiService.get<unknown>('kanban/opportunities', {
      ...quiet,
      params: query,
    });
    return normalizeOpportunityPage(camel(response.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const fetchColumnPage = (input: {
  boardId: number;
  columnId: number;
  page: number;
  search: string;
  sort: LeadSort;
  range: LeadRange;
}) => fetchOpportunityPage(leadQuery(input));

export const fetchArchivedPage = (boardId: number, page: number, search: string) =>
  fetchOpportunityPage(
    leadQuery({
      boardId,
      page,
      search,
      sort: 'newest',
      range: 'all',
      archived: true,
    }),
  );

export const fetchOpportunity = async (opportunityId: number): Promise<CrmOpportunity> => {
  try {
    const response = await apiService.get<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}`,
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const updateOpportunityDetails = async (
  opportunityId: number,
  input: { product: string; service: string; value: number | null },
) => {
  try {
    const response = await apiService.patch<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}`,
      {
        sales_opportunity: {
          product: input.product.trim(),
          service: input.service.trim(),
          value: input.value,
        },
      },
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.SAVE_ERROR'));
  }
};

export const createBoardOpportunity = async (columnId: number, input: CreateOpportunityInput) => {
  const value = parseOpportunityValue(input.value);
  try {
    const response = await apiService.post<{ data: unknown }>(
      'kanban/opportunities',
      {
        sales_opportunity: {
          sales_kanban_column_id: columnId,
          title: input.title.trim(),
          value: value,
          currency: 'BRL',
          contact: {
            name: input.name.trim(),
            phone_number: input.phone.trim(),
            email: input.email.trim() || undefined,
          },
        },
      },
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.CREATE_ERROR'));
  }
};

export const moveOpportunity = async (
  opportunityId: number,
  columnId: number,
  transition?: {
    sale?: Partial<Record<SaleFieldKey, string>>;
    lost?: { reason: LossReason; notes: string };
  },
) => {
  try {
    const response = await apiService.patch<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}/move_to_column`,
      { column_id: columnId, ...transition },
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.MOVE_ERROR'));
  }
};

export const archiveOpportunity = async (opportunityId: number) => {
  try {
    await apiService.patch(`kanban/opportunities/${opportunityId}/archive`, {}, quiet);
  } catch (error) {
    fail(error, i18n.t('CRM.MOVE_ERROR'));
  }
};

export const restoreOpportunity = async (opportunityId: number, columnId: number) => {
  try {
    const response = await apiService.patch<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}/restore`,
      { column_id: columnId },
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.MOVE_ERROR'));
  }
};

export const createOpportunityNote = async (opportunityId: number, content: string) => {
  try {
    await apiService.post(`kanban/opportunities/${opportunityId}/create_note`, { content }, quiet);
  } catch (error) {
    fail(error, i18n.t('CRM.NOTE_ERROR'));
  }
};

export const fetchScheduledActions = async (
  params: Record<string, string>,
): Promise<ScheduledActionsPage> => {
  try {
    const response = await apiService.get<unknown>('kanban/scheduled_actions', {
      ...quiet,
      params,
    });
    return normalizeScheduledActions(camel(response.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const runScheduledAction = async (opportunityId: number, actionId: number) => {
  try {
    await apiService.post(
      `kanban/opportunities/${opportunityId}/scheduled_actions/${actionId}/execute`,
      {},
      quiet,
    );
  } catch (error) {
    fail(error, i18n.t('CRM.SCHEDULE_ERROR'));
  }
};

export const cancelScheduledAction = async (opportunityId: number, actionId: number) => {
  try {
    await apiService.delete(
      `kanban/opportunities/${opportunityId}/scheduled_actions/${actionId}`,
      quiet,
    );
  } catch (error) {
    fail(error, i18n.t('CRM.SCHEDULE_ERROR'));
  }
};
