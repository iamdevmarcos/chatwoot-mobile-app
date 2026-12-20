import camelcaseKeys from 'camelcase-keys';

import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';

import { readApiError } from './sidePanelLogic';
import type {
  CommercialSidebar,
  ContactNote,
  ContactRecord,
  LossReason,
  SaleFieldKey,
  SalesMethodChecklist,
  SalesScript,
  ScheduledAction,
  ScriptPhase,
} from './sidePanelTypes';

const quiet = { silent: true } as AccountScopedRequestConfig;

const asRecord = (value: unknown) =>
  value && typeof value === 'object'
    ? (camelcaseKeys(value as Record<string, unknown>, { deep: true }) as object)
    : {};

const fail = (error: unknown, fallback: string): never => {
  throw new Error(readApiError(error, fallback));
};

export const fetchContactRecord = async (contactId: number): Promise<ContactRecord> => {
  try {
    const response = await apiService.get<{ payload: ContactRecord }>(
      `contacts/${contactId}?include_contact_inboxes=false`,
      quiet,
    );
    const payload = asRecord(response.data.payload) as ContactRecord;
    return {
      ...payload,
      customAttributes: payload.customAttributes ?? {},
      additionalAttributes: payload.additionalAttributes ?? {},
    };
  } catch (error) {
    return fail(error, 'CONTACT_LOAD');
  }
};

export const updateContactRecord = async (
  contactId: number,
  body: Record<string, unknown>,
): Promise<ContactRecord> => {
  try {
    const response = await apiService.patch<{ payload: ContactRecord }>(
      `contacts/${contactId}?include_contact_inboxes=false`,
      body,
      quiet,
    );
    const payload = asRecord(response.data.payload) as ContactRecord;
    return {
      ...payload,
      customAttributes: payload.customAttributes ?? {},
      additionalAttributes: payload.additionalAttributes ?? {},
    };
  } catch (error) {
    return fail(error, 'CONTACT_UPDATE');
  }
};

export const deleteContactRecord = async (contactId: number) => {
  try {
    await apiService.delete(`contacts/${contactId}`, quiet);
  } catch (error) {
    fail(error, 'CONTACT_DELETE');
  }
};

export const searchContacts = async (query: string): Promise<ContactRecord[]> => {
  try {
    const response = await apiService.get<{ payload: ContactRecord[] }>('contacts/search', {
      ...quiet,
      params: { q: query, include_contact_inboxes: false },
    });
    return (response.data.payload ?? []).map(contact => asRecord(contact) as ContactRecord);
  } catch (error) {
    return fail(error, 'CONTACT_SEARCH');
  }
};

export const mergeContacts = async (baseContactId: number, mergeeContactId: number) => {
  try {
    await apiService.post(
      'actions/contact_merge',
      {
        base_contact_id: baseContactId,
        mergee_contact_id: mergeeContactId,
      },
      quiet,
    );
  } catch (error) {
    fail(error, 'CONTACT_MERGE');
  }
};

export const fetchContactNotes = async (contactId: number): Promise<ContactNote[]> => {
  try {
    const response = await apiService.get<ContactNote[]>(`contacts/${contactId}/notes`, quiet);
    return (response.data ?? []).map(note => asRecord(note) as ContactNote);
  } catch (error) {
    return fail(error, 'NOTES_LOAD');
  }
};

export const createContactNote = async (
  contactId: number,
  content: string,
): Promise<ContactNote> => {
  try {
    const response = await apiService.post<ContactNote>(
      `contacts/${contactId}/notes`,
      { note: { content } },
      quiet,
    );
    return asRecord(response.data) as ContactNote;
  } catch (error) {
    return fail(error, 'NOTES_SAVE');
  }
};

export const deleteContactNote = async (contactId: number, noteId: number) => {
  try {
    await apiService.delete(`contacts/${contactId}/notes/${noteId}`, quiet);
  } catch (error) {
    fail(error, 'NOTES_DELETE');
  }
};

export const fetchSalesMethodChecklist = async (
  conversationId: number,
  salesMethodId?: number,
): Promise<SalesMethodChecklist> => {
  try {
    const response = await apiService.post<SalesMethodChecklist>(
      `conversations/${conversationId}/sales_method_checklist`,
      salesMethodId ? { sales_method_id: salesMethodId } : {},
      quiet,
    );
    return asRecord(response.data) as SalesMethodChecklist;
  } catch (error) {
    return fail(error, 'SALES_METHOD_LOAD');
  }
};

export const resetSalesMethodChecklist = async (conversationId: number, salesMethodId: number) => {
  try {
    const response = await apiService.post<SalesMethodChecklist>(
      `conversations/${conversationId}/sales_method_checklist/reset`,
      { sales_method_id: salesMethodId },
      quiet,
    );
    return asRecord(response.data) as SalesMethodChecklist;
  } catch (error) {
    return fail(error, 'SALES_METHOD_RESET');
  }
};

export const toggleSalesMethodStep = async (
  conversationId: number,
  stepId: string,
  completed: boolean,
) => {
  try {
    const response = await apiService.patch<SalesMethodChecklist>(
      `conversations/${conversationId}/sales_method_checklist/steps/${stepId}`,
      { completed },
      quiet,
    );
    return asRecord(response.data) as SalesMethodChecklist;
  } catch (error) {
    return fail(error, 'SALES_METHOD_UPDATE');
  }
};

export const triggerSalesMethodAi = async (
  conversationId: number,
  actionType: 'fill_with_ai' | 'evaluate_with_ai',
) => {
  try {
    await apiService.post(
      `conversations/${conversationId}/sales_method_checklist/ai_actions/${actionType}`,
      {},
      quiet,
    );
  } catch (error) {
    fail(error, 'SALES_METHOD_AI');
  }
};

export const fetchCommercialSidebar = async (
  conversationId: number,
): Promise<CommercialSidebar> => {
  try {
    const response = await apiService.get<{ data: CommercialSidebar }>(
      'kanban/opportunities/sidebar',
      { ...quiet, params: { conversation_id: conversationId, context: 'contact' } },
    );
    return asRecord(response.data.data) as CommercialSidebar;
  } catch (error) {
    return fail(error, 'COMMERCIAL_LOAD');
  }
};

export const createOpportunity = async (
  contactId: number,
  conversationId: number,
  columnId: number,
) => {
  try {
    await apiService.post(
      'kanban/opportunities',
      {
        sales_opportunity: {
          contact_id: contactId,
          conversation_id: conversationId,
          sales_kanban_column_id: columnId,
        },
      },
      quiet,
    );
  } catch (error) {
    fail(error, 'OPPORTUNITY_CREATE');
  }
};

export const updateOpportunityTitle = async (opportunityId: number, title: string) => {
  try {
    await apiService.patch(
      `kanban/opportunities/${opportunityId}`,
      { sales_opportunity: { title } },
      quiet,
    );
  } catch (error) {
    fail(error, 'OPPORTUNITY_UPDATE');
  }
};

export const moveOpportunityToColumn = async (
  opportunityId: number,
  columnId: number,
  transition?: {
    sale?: Partial<Record<SaleFieldKey, string>>;
    lost?: { reason: LossReason; notes: string };
  },
) => {
  try {
    await apiService.patch(
      `kanban/opportunities/${opportunityId}/move_to_column`,
      { column_id: columnId, ...transition },
      quiet,
    );
  } catch (error) {
    fail(error, 'OPPORTUNITY_MOVE');
  }
};

export const saveScheduledAction = async (
  opportunityId: number,
  conversationId: number,
  payload: {
    id?: number;
    scheduledAt: string;
    privateNote: string;
    customerMessage: string;
    reopenConversation: boolean;
    templateParams?: Record<string, unknown> | null;
  },
): Promise<ScheduledAction> => {
  const body = {
    conversation_id: conversationId,
    scheduled_action: {
      scheduled_at: payload.scheduledAt,
      private_note: payload.privateNote,
      customer_message: payload.customerMessage,
      reopen_conversation: payload.reopenConversation,
      ...(payload.templateParams ? { template_params: payload.templateParams } : {}),
    },
  };
  try {
    const response = payload.id
      ? await apiService.patch<{ data: ScheduledAction }>(
          `kanban/opportunities/${opportunityId}/scheduled_actions/${payload.id}`,
          body,
          quiet,
        )
      : await apiService.post<{ data: ScheduledAction }>(
          `kanban/opportunities/${opportunityId}/scheduled_actions`,
          body,
          quiet,
        );
    return asRecord(response.data.data) as ScheduledAction;
  } catch (error) {
    return fail(error, 'SCHEDULE_SAVE');
  }
};

export const deleteScheduledAction = async (opportunityId: number, actionId: number) => {
  try {
    await apiService.delete(
      `kanban/opportunities/${opportunityId}/scheduled_actions/${actionId}`,
      quiet,
    );
  } catch (error) {
    fail(error, 'SCHEDULE_DELETE');
  }
};

export const executeScheduledAction = async (opportunityId: number, actionId: number) => {
  try {
    await apiService.post(
      `kanban/opportunities/${opportunityId}/scheduled_actions/${actionId}/execute`,
      {},
      quiet,
    );
  } catch (error) {
    fail(error, 'SCHEDULE_EXECUTE');
  }
};

export const fetchScriptPhases = async (): Promise<ScriptPhase[]> => {
  try {
    const response = await apiService.get<ScriptPhase[]>('sales_script_phases', quiet);
    return (response.data ?? []).map(phase => asRecord(phase) as ScriptPhase);
  } catch (error) {
    return fail(error, 'SCRIPTS_LOAD');
  }
};

export const fetchPhaseScripts = async (phaseId: number): Promise<SalesScript[]> => {
  try {
    const response = await apiService.get<SalesScript[]>('sales_scripts', {
      ...quiet,
      params: { phase_id: phaseId },
    });
    return (response.data ?? []).map(script => asRecord(script) as SalesScript);
  } catch (error) {
    return fail(error, 'SCRIPTS_LOAD');
  }
};
