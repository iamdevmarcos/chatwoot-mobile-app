import axios from 'axios';
import camelcaseKeys from 'camelcase-keys';

import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { readApiError } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type { LossReason, SaleFieldKey } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import i18n from '@/i18n';

import {
  columnDetail,
  peekContactName,
  peekMessages,
  previewPageSize,
  type PeekMessage,
} from './kanbanColumn';
import {
  leadQuery,
  normalizeBoard,
  normalizeDashboard,
  normalizeOpportunity,
  normalizeOpportunityPage,
  findSidebarScheduleMessage,
  normalizeOpportunityAppointments,
  normalizeScheduleAppointment,
  normalizeScheduledActions,
  normalizeSchedulesPage,
} from './crmModel';
import {
  defaultScheduleQuery,
  kindEndpoint,
  scheduleOpportunityFromLead,
  scheduleQueryParams,
  shiftSchedulePeriod,
} from './scheduleModule';
import type {
  AppointmentPayload,
  CrmDashboard,
  CrmOpportunity,
  KanbanBoard,
  KanbanAdvancedFilters,
  LeadRange,
  LeadSort,
  OpportunityChoice,
  OpportunityPage,
  ScheduleAppointment,
  ScheduleKindFilter,
  ScheduleMessage,
  ScheduledActionsPage,
  SchedulesPage,
} from './crmTypes';

const quiet = { silent: true } as AccountScopedRequestConfig;

const camel = (value: unknown) =>
  value && typeof value === 'object'
    ? camelcaseKeys(value as Record<string, unknown>, { deep: true })
    : {};

const fail = (error: unknown, fallback: string): never => {
  throw new Error(readApiError(error, fallback), { cause: error });
};

export const isCanceledRequest = (error: unknown) =>
  axios.isCancel(error) || (error instanceof Error && error.name === 'CanceledError');

export const fetchCrmDashboard = async (
  params?: Record<string, string | number>,
  accountId?: number,
): Promise<CrmDashboard> => {
  try {
    const response = await apiService.get<{ data: unknown }>('kanban/dashboard', {
      ...quiet,
      ...(accountId != null ? { accountId } : {}),
      params,
    });
    return normalizeDashboard(camel(response.data.data));
  } catch (error) {
    if (isCanceledRequest(error)) throw error;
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
  query: Record<string, string | number | string[]>,
  signal?: AbortSignal,
): Promise<OpportunityPage> => {
  try {
    const response = await apiService.get<unknown>('kanban/opportunities', {
      ...quiet,
      params: query,
      signal,
    });
    return normalizeOpportunityPage(camel(response.data));
  } catch (error) {
    if (isCanceledRequest(error)) throw error;
    return fail(error, i18n.t('CRM.LOAD_ERROR'));
  }
};

export const fetchColumnPage = (
  input: {
    boardId: number;
    columnId: number;
    page: number;
    search: string;
    sort: LeadSort;
    range: LeadRange;
    filters?: KanbanAdvancedFilters;
  },
  signal?: AbortSignal,
) => fetchOpportunityPage(leadQuery(input), signal);

const rejectedReason = (result: PromiseSettledResult<readonly [number, number]>) =>
  result.status === 'rejected' ? result.reason : undefined;

export const fetchColumnCounts = async (
  columnIds: number[],
  filters: {
    boardId: number;
    search: string;
    sort: LeadSort;
    range: LeadRange;
    filters?: KanbanAdvancedFilters;
  },
  signal?: AbortSignal,
) => {
  if (signal?.aborted) throw new axios.CanceledError();
  const settled = await Promise.allSettled(
    columnIds.map(async columnId => {
      const page = await fetchOpportunityPage(
        leadQuery({ ...filters, columnId, page: 1, perPage: 1 }),
        signal,
      );
      return [columnId, page.count] as const;
    }),
  );
  const canceled = settled.map(rejectedReason).find(reason => isCanceledRequest(reason));
  if (signal?.aborted || canceled) throw canceled ?? new axios.CanceledError();
  const counts: Record<number, number> = {};
  settled.forEach(result => {
    if (result.status === 'fulfilled') counts[result.value[0]] = result.value[1];
  });
  if (settled.some(result => result.status === 'rejected') && Object.keys(counts).length === 0) {
    const rejected = settled.find(result => result.status === 'rejected');
    fail(rejected?.status === 'rejected' ? rejected.reason : undefined, i18n.t('CRM.LOAD_ERROR'));
  }
  return counts;
};

const columnPath = (boardId: number, columnId: number, action = '') =>
  `kanban/boards/${boardId}/columns/${columnId}${action}`;

const columnError = (error: unknown): never => {
  const data =
    error && typeof error === 'object' && 'response' in error
      ? (error as { response?: { data?: { message?: unknown; error?: unknown } } }).response?.data
      : undefined;
  const message =
    typeof data?.message === 'string' && data.message
      ? data.message
      : typeof data?.error === 'string' && data.error
        ? data.error
        : '';
  throw new Error(message || i18n.t('CRM.COLUMN_ERROR'));
};

export const fetchKanbanColumn = async (boardId: number, columnId: number) => {
  try {
    const response = await apiService.get<{ data: unknown }>(columnPath(boardId, columnId), quiet);
    return columnDetail(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.COLUMN_ERROR'));
  }
};

export const createKanbanColumn = async (boardId: number, column: Record<string, unknown>) => {
  try {
    const response = await apiService.post<{ data: { id?: number } }>(
      `kanban/boards/${boardId}/columns`,
      { sales_kanban_column: column },
      quiet,
    );
    const created = camel(response.data.data) as { id?: number };
    return typeof created.id === 'number' ? created.id : null;
  } catch (error) {
    return columnError(error);
  }
};

export const updateKanbanColumn = async (
  boardId: number,
  columnId: number,
  column: Record<string, unknown>,
) => {
  try {
    await apiService.patch(columnPath(boardId, columnId), { sales_kanban_column: column }, quiet);
  } catch (error) {
    columnError(error);
  }
};

export const deleteKanbanColumn = async (boardId: number, columnId: number) => {
  try {
    await apiService.delete(columnPath(boardId, columnId), quiet);
  } catch (error) {
    columnError(error);
  }
};

export const moveKanbanColumn = async (
  boardId: number,
  columnId: number,
  direction: 'up' | 'down',
) => {
  try {
    await apiService.patch(
      columnPath(boardId, columnId, direction === 'up' ? '/move_up' : '/move_down'),
      {},
      quiet,
    );
  } catch (error) {
    columnError(error);
  }
};

export const deactivateKanbanColumn = async (boardId: number, columnId: number) => {
  try {
    await apiService.patch(columnPath(boardId, columnId, '/deactivate'), {}, quiet);
  } catch (error) {
    columnError(error);
  }
};

export type ConversationPreview = {
  messages: PeekMessage[];
  contactName: string;
  hasMore: boolean;
};

export const fetchConversationPreview = async (
  conversationId: number,
  before?: number,
): Promise<ConversationPreview> => {
  const params: Record<string, number | boolean> = {
    limit: previewPageSize,
    include_contact_conversations: false,
  };
  if (before) params.before = before;
  try {
    const response = await apiService.get<unknown>(`conversations/${conversationId}/messages`, {
      ...quiet,
      params,
    });
    const payload = camel(response.data) as { payload?: unknown; meta?: unknown };
    const messages = peekMessages(payload.payload);
    return {
      messages,
      contactName: peekContactName(payload.meta),
      hasMore: messages.length === previewPageSize,
    };
  } catch (error) {
    return fail(error, i18n.t('CRM.PEEK_ERROR'));
  }
};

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

export type ExistingContact = { id: number; name: string; email: string; phone: string };

export class ExistingContactsError extends Error {
  contacts: ExistingContact[];

  constructor(contacts: ExistingContact[]) {
    super('contact_already_exists');
    this.contacts = contacts;
  }
}

export const createBoardOpportunity = async (input: {
  columnId: number;
  title: string;
  product: string;
  service: string;
  contactId?: number;
  contact?: { name: string; phone: string; email: string };
}) => {
  const opportunity: Record<string, unknown> = {
    sales_kanban_column_id: input.columnId,
    title: input.title.trim(),
    product: input.product.trim(),
    service: input.service.trim(),
    currency: 'BRL',
  };
  if (input.contactId) {
    opportunity.contact_id = input.contactId;
  } else if (input.contact) {
    opportunity.contact = {
      name: input.contact.name.trim(),
      phone_number: input.contact.phone.trim(),
      email: input.contact.email.trim() || undefined,
    };
  }
  try {
    const response = await apiService.post<{ data: unknown }>(
      'kanban/opportunities',
      { sales_opportunity: opportunity },
      quiet,
    );
    return normalizeOpportunity(camel(response.data.data));
  } catch (error) {
    const data =
      error && typeof error === 'object' && 'response' in error
        ? (
            error as {
              response?: { status?: number; data?: { contacts?: Record<string, unknown>[] } };
            }
          ).response
        : undefined;
    const contacts = data?.status === 409 ? data.data?.contacts : undefined;
    if (contacts?.length) {
      throw new ExistingContactsError(
        contacts.map(contact => ({
          id: Number(contact.id) || 0,
          name: typeof contact.name === 'string' ? contact.name : '',
          email: typeof contact.email === 'string' ? contact.email : '',
          phone: typeof contact.phone_number === 'string' ? contact.phone_number : '',
        })),
      );
    }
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
  accountId?: number,
): Promise<ScheduledActionsPage> => {
  try {
    const response = await apiService.get<unknown>('kanban/scheduled_actions', {
      ...quiet,
      ...(accountId != null ? { accountId } : {}),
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

export const fetchSchedules = async (
  kind: ScheduleKindFilter,
  params: Record<string, string>,
): Promise<SchedulesPage> => {
  try {
    const response = await apiService.get<unknown>(kindEndpoint(kind), {
      ...quiet,
      params,
    });
    return normalizeSchedulesPage(camel(response.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.SCHEDULES_LOAD_ERROR'));
  }
};

export const fetchAllSchedules = async (
  kind: ScheduleKindFilter,
  params: Record<string, string>,
): Promise<SchedulesPage> => {
  const first = await fetchSchedules(kind, { ...params, page: '1' });
  const records = [...first.records];
  let next = first.nextPage;
  while (next) {
    const page = await fetchSchedules(kind, {
      ...params,
      page: String(next),
      skip_summary: 'true',
    });
    records.push(...page.records);
    next = page.nextPage;
  }
  return { ...first, records, nextPage: null };
};

export const fetchAppointment = async (
  opportunityId: number,
  appointmentId: number,
): Promise<ScheduleAppointment> => {
  try {
    const response = await apiService.get<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}/appointments/${appointmentId}`,
      quiet,
    );
    return normalizeScheduleAppointment(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.APPOINTMENT_LOAD_ERROR'));
  }
};

const reminderBody = (reminder: AppointmentPayload['reminders'][number]) => ({
  ...(reminder.id ? { id: reminder.id } : {}),
  ...(reminder.conversationId ? { conversation_id: reminder.conversationId } : {}),
  minutes_before: reminder.minutesBefore,
  private_note: reminder.privateNote,
  customer_message: reminder.customerMessage,
  template_params: reminder.templateParams,
  reopen_conversation: reminder.reopenConversation,
});

const appointmentBody = (payload: AppointmentPayload) => ({
  name: payload.name.trim(),
  description: payload.description,
  starts_at: payload.startsAt,
  ends_at: payload.endsAt,
  reminders: payload.reminders.map(reminderBody),
});

export class OpportunityChoiceError extends Error {
  opportunities: OpportunityChoice[];

  constructor(opportunities: OpportunityChoice[]) {
    super('opportunity_choice_required');
    this.opportunities = opportunities;
  }
}

const appointmentError = (error: unknown, fallback: string): never => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          error?: string;
          message?: string;
          contacts?: { id?: number; name?: string; email?: string; phone_number?: string }[];
          opportunities?: { id?: number; title?: string; stage?: string }[];
        }
      | undefined;
    if (data?.error === 'contact_already_exists' && Array.isArray(data.contacts)) {
      throw new ExistingContactsError(
        data.contacts.map(contact => ({
          id: Number(contact.id) || 0,
          name: typeof contact.name === 'string' ? contact.name : '',
          email: typeof contact.email === 'string' ? contact.email : '',
          phone: typeof contact.phone_number === 'string' ? contact.phone_number : '',
        })),
      );
    }
    if (data?.error === 'opportunity_choice_required' && Array.isArray(data.opportunities)) {
      throw new OpportunityChoiceError(
        data.opportunities.map(item => ({
          id: Number(item.id) || 0,
          title: typeof item.title === 'string' ? item.title : '',
          stage: typeof item.stage === 'string' ? item.stage : '',
        })),
      );
    }
    if (data?.error === 'opportunity_owned_by_other' && typeof data.message === 'string') {
      throw new Error(data.message);
    }
  }
  return fail(error, fallback);
};

export const createCalendarAppointment = async (input: {
  inboxId: number;
  opportunityId?: number;
  contactId?: number;
  contact?: { name: string; phone: string; email: string };
  appointment: AppointmentPayload;
}): Promise<ScheduleAppointment> => {
  try {
    const response = await apiService.post<{ data: unknown }>(
      'kanban/appointments',
      {
        inbox_id: input.inboxId,
        ...(input.opportunityId ? { opportunity_id: input.opportunityId } : {}),
        ...(input.contactId ? { contact_id: input.contactId } : {}),
        ...(input.contact
          ? {
              contact: {
                name: input.contact.name.trim(),
                phone_number: input.contact.phone.trim(),
                email: input.contact.email.trim() || undefined,
              },
            }
          : {}),
        appointment: appointmentBody(input.appointment),
      },
      quiet,
    );
    return normalizeScheduleAppointment(camel(response.data.data));
  } catch (error) {
    return appointmentError(error, i18n.t('CRM.APPOINTMENT_SAVE_ERROR'));
  }
};

export const updateAppointment = async (
  opportunityId: number,
  appointmentId: number,
  payload: AppointmentPayload,
): Promise<ScheduleAppointment> => {
  try {
    const response = await apiService.patch<{ data: unknown }>(
      `kanban/opportunities/${opportunityId}/appointments/${appointmentId}`,
      { appointment: appointmentBody(payload) },
      quiet,
    );
    return normalizeScheduleAppointment(camel(response.data.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.APPOINTMENT_SAVE_ERROR'));
  }
};

export const cancelAppointment = async (opportunityId: number, appointmentId: number) => {
  try {
    await apiService.delete(
      `kanban/opportunities/${opportunityId}/appointments/${appointmentId}`,
      quiet,
    );
  } catch (error) {
    fail(error, i18n.t('CRM.APPOINTMENT_SAVE_ERROR'));
  }
};

export const fetchOpportunityAppointments = async (
  opportunityId: number,
): Promise<ScheduleAppointment[]> => {
  try {
    const response = await apiService.get<unknown>(
      `kanban/opportunities/${opportunityId}/appointments`,
      quiet,
    );
    return normalizeOpportunityAppointments(camel(response.data));
  } catch (error) {
    return fail(error, i18n.t('CRM.APPOINTMENT_LOAD_ERROR'));
  }
};

const fetchSidebarScheduleMessage = async (
  conversationDisplayId: number,
  opportunityId: number,
  actionId: number,
  opportunity: ReturnType<typeof scheduleOpportunityFromLead>,
): Promise<ScheduleMessage | null> => {
  const response = await apiService.get<{ data: unknown }>('kanban/opportunities/sidebar', {
    ...quiet,
    params: { conversation_id: conversationDisplayId },
  });
  return findSidebarScheduleMessage(
    camel(response.data.data),
    opportunityId,
    actionId,
    opportunity,
  );
};

export const fetchScheduleMessage = async (
  opportunityId: number,
  actionId: number,
): Promise<ScheduleMessage> => {
  const lead = await fetchOpportunity(opportunityId);
  const opportunity = scheduleOpportunityFromLead(lead);
  const appointments = await fetchOpportunityAppointments(opportunityId).catch(() => []);
  for (const appointment of appointments) {
    const reminder = appointment.reminders.find(item => item.id === actionId);
    if (reminder) return reminder;
  }
  for (const conversation of lead.conversations) {
    const found = await fetchSidebarScheduleMessage(
      conversation.displayId,
      opportunityId,
      actionId,
      opportunity,
    ).catch(() => null);
    if (found) return found;
  }
  const now = new Date();
  const base = defaultScheduleQuery(now);
  const queries = [
    scheduleQueryParams(base, now, 1, '200'),
    scheduleQueryParams({ ...base, period: 'overdue' }, now, 1, '200'),
  ];
  for (let step = -12; step <= 3; step += 1) {
    if (step === 0) continue;
    queries.push(scheduleQueryParams(shiftSchedulePeriod(base, now, step), now, 1, '200'));
  }
  for (const params of queries) {
    if (!params) continue;
    const page = await fetchAllSchedules('messages', params).catch(() => null);
    const found = page?.records.find(
      (record): record is ScheduleMessage => record.kind === 'message' && record.id === actionId,
    );
    if (found) return found;
  }
  throw new Error(i18n.t('CRM.SCHEDULES_LOAD_ERROR'));
};

const DEFAULT_BOARD_COLUMNS = ['Novo', 'Atendimento IA', 'Atendimento', 'Ganho', 'Perdido'];

export const enableInboxCrm = async (
  inboxId: number,
  boardName: string,
  kanbanEnabled: boolean,
) => {
  try {
    if (!kanbanEnabled) {
      await apiService.patch(`inboxes/${inboxId}`, { kanban_enabled: true }, quiet);
    }
    await apiService.post(
      'kanban/boards',
      {
        sales_kanban_board: {
          name: boardName.trim(),
          inbox_id: inboxId,
          default_column_names: DEFAULT_BOARD_COLUMNS,
        },
      },
      quiet,
    );
  } catch (error) {
    fail(error, i18n.t('CRM.APPOINTMENT_ENABLE_ERROR'));
  }
};

export const updateScheduledAction = async (
  opportunityId: number,
  actionId: number,
  payload: {
    scheduledAt: string;
    privateNote: string;
    customerMessage: string;
    reopenConversation: boolean;
    templateParams?: Record<string, unknown> | null;
  },
) => {
  try {
    await apiService.patch(
      `kanban/opportunities/${opportunityId}/scheduled_actions/${actionId}`,
      {
        scheduled_action: {
          scheduled_at: payload.scheduledAt,
          private_note: payload.privateNote,
          customer_message: payload.customerMessage,
          reopen_conversation: payload.reopenConversation,
          template_params: payload.templateParams ?? {},
        },
      },
      quiet,
    );
  } catch (error) {
    fail(error, i18n.t('CRM.SCHEDULE_SAVE_ERROR'));
  }
};
