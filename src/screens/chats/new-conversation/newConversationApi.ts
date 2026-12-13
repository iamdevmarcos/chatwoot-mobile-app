import camelcaseKeys from 'camelcase-keys';

import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { readApiError } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type { Inbox } from '@/types/Inbox';

import {
  conflictAssignment,
  contactCreatePayload,
  mergeContactableInboxes,
  reachableContacts,
  toComposeContact,
  type ComposeContact,
  type ContactableInbox,
  type ContactableInboxRow,
  type ConversationCreateBody,
  type OpportunityConfiguration,
  type OpportunityStage,
} from './newConversationModel';

const quiet = { silent: true } as AccountScopedRequestConfig;

export class ComposeRequestError extends Error {
  readonly assigneeName: string | null;
  readonly teamName: string | null;

  constructor(
    message: string,
    assignment: { assigneeName: string | null; teamName: string | null },
  ) {
    super(message);
    this.name = 'ComposeRequestError';
    this.assigneeName = assignment.assigneeName;
    this.teamName = assignment.teamName;
  }
}

function responseBody(error: unknown): unknown {
  if (!error || typeof error !== 'object' || !('response' in error)) return null;
  return (error as { response?: { data?: unknown } }).response?.data ?? null;
}

const fail = (error: unknown, fallback: string): never => {
  const assignment = conflictAssignment(responseBody(error));
  throw new ComposeRequestError(readApiError(error, fallback), assignment);
};

function readContact(value: Record<string, unknown>): ComposeContact | null {
  const contact = camelcaseKeys(value, { deep: true }) as {
    id?: unknown;
    name?: string | null;
    email?: string | null;
    phoneNumber?: string | null;
    thumbnail?: string | null;
  };
  if (typeof contact.id !== 'number') return null;
  return toComposeContact({
    id: contact.id,
    name: contact.name,
    email: contact.email,
    phoneNumber: contact.phoneNumber,
    thumbnail: contact.thumbnail,
  });
}

export type ExistingConversation = {
  id: number;
  assigneeId: number | null;
  assigneeName: string | null;
  teamName: string | null;
};

export type CreatedConversation = {
  id: number;
  assigneeId: number | null;
  assigneeName: string | null;
};

export async function searchComposeContacts(query: string): Promise<ComposeContact[]> {
  try {
    const response = await apiService.get<{ payload?: Record<string, unknown>[] }>(
      'contacts/search',
      {
        ...quiet,
        params: { q: query, include_contact_inboxes: false },
      },
    );
    const contacts = (response.data.payload ?? []).flatMap(contact => {
      const parsed = readContact(contact);
      return parsed ? [parsed] : [];
    });
    return reachableContacts(contacts);
  } catch (error) {
    return fail(error, 'SEARCH_ERROR');
  }
}

export async function createComposeContact(query: string): Promise<ComposeContact> {
  const payload = contactCreatePayload(query);
  if (!payload) {
    throw new Error('CONTACT_INVALID');
  }
  try {
    const response = await apiService.post<{
      payload?: { contact?: Record<string, unknown> };
    }>('contacts', payload, quiet);
    const contact = response.data.payload?.contact;
    const parsed = contact ? readContact(contact) : null;
    if (!parsed) {
      throw new Error('CONTACT_ERROR');
    }
    return parsed;
  } catch (error) {
    if (error instanceof Error && error.message === 'CONTACT_ERROR') throw error;
    return fail(error, 'CONTACT_ERROR');
  }
}

export async function fetchContactableInboxes(
  contactId: number,
  known: Inbox[],
): Promise<ContactableInbox[]> {
  try {
    const response = await apiService.get<{ payload?: Record<string, unknown>[] }>(
      `contacts/${contactId}/contactable_inboxes`,
      quiet,
    );
    const rows = (response.data.payload ?? []).map(
      row => camelcaseKeys(row, { deep: true }) as ContactableInboxRow,
    );
    return mergeContactableInboxes(rows, known);
  } catch (error) {
    return fail(error, 'INBOX_ERROR');
  }
}

export async function fetchExistingConversation(
  contactId: number,
  inboxId: number,
): Promise<ExistingConversation | null> {
  try {
    const response = await apiService.get<{ payload?: Record<string, unknown>[] }>(
      `contacts/${contactId}/conversations`,
      { ...quiet, params: { inbox_id: inboxId } },
    );
    const first = response.data.payload?.[0];
    if (!first) return null;
    const conversation = camelcaseKeys(first, { deep: true }) as {
      id?: number;
      meta?: { assignee?: { id?: number; name?: string }; team?: { name?: string } };
    };
    if (typeof conversation.id !== 'number') return null;
    const assigneeId = conversation.meta?.assignee?.id;
    return {
      id: conversation.id,
      assigneeId: typeof assigneeId === 'number' ? assigneeId : null,
      assigneeName: conversation.meta?.assignee?.name ?? null,
      teamName: conversation.meta?.team?.name ?? null,
    };
  } catch (error) {
    return fail(error, 'EXISTING_ERROR');
  }
}

export async function fetchOpportunityConfiguration(
  inboxId: number,
): Promise<OpportunityConfiguration | null> {
  try {
    const response = await apiService.get<{ data?: Record<string, unknown> | null }>(
      'kanban/boards/opportunity_configuration',
      { ...quiet, params: { inbox_id: inboxId } },
    );
    if (!response.data.data) return null;
    const data = camelcaseKeys(response.data.data, { deep: true }) as {
      boardName?: string;
      defaultStageId?: number;
      stages?: OpportunityStage[];
    };
    return {
      boardName: data.boardName ?? '',
      defaultStageId: typeof data.defaultStageId === 'number' ? data.defaultStageId : null,
      stages: data.stages ?? [],
    };
  } catch {
    return null;
  }
}

export async function createComposeConversation(
  body: ConversationCreateBody,
): Promise<CreatedConversation> {
  try {
    const response = await apiService.post<{
      id?: number;
      meta?: { assignee?: { id?: number; name?: string } };
    }>('conversations', body, quiet);
    if (typeof response.data.id !== 'number') {
      throw new Error('CREATE_FAILED');
    }
    const assignee = response.data.meta?.assignee;
    return {
      id: response.data.id,
      assigneeId: typeof assignee?.id === 'number' ? assignee.id : null,
      assigneeName: assignee?.name ?? null,
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'CREATE_FAILED') throw error;
    return fail(error, 'CREATE_FAILED');
  }
}

export async function assignComposeConversation(
  conversationId: number,
  assigneeId: number,
): Promise<void> {
  try {
    await apiService.post(
      `conversations/${conversationId}/assignments`,
      { assignee_id: assigneeId },
      quiet,
    );
  } catch (error) {
    return fail(error, 'ASSIGN_ERROR');
  }
}
