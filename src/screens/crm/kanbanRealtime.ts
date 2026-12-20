import { shiftListedCounts } from './kanbanColumn';
import type { CrmOpportunity, LeadSort, OpportunityConversation } from './crmTypes';

export type KanbanRealtimeEvent = {
  name: string;
  data: Record<string, unknown>;
};

export type KanbanRealtimeState = {
  columnId: number;
  leads: CrmOpportunity[];
  count: number;
  counts: Record<number, number>;
};

export type KanbanRealtimePlan =
  | { type: 'ignore' }
  | { type: 'patch'; leads: CrmOpportunity[] }
  | { type: 'remove'; leads: CrmOpportunity[]; count: number; counts: Record<number, number> }
  | { type: 'enter'; opportunityId: number }
  | { type: 'recount' };

const TO_COLUMN_KEYS = [
  'to_column_id',
  'toColumnId',
  'column_id',
  'columnId',
  'target_column_id',
  'targetColumnId',
  'sales_kanban_column_id',
];

const FROM_COLUMN_KEYS = ['from_column_id', 'fromColumnId', 'source_column_id', 'sourceColumnId'];

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const integer = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const numberOrNull = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
};

const has = (data: Record<string, unknown>, ...keys: string[]) => keys.some(key => key in data);

const first = (data: Record<string, unknown>, ...keys: string[]) => {
  const key = keys.find(item => item in data);
  return key === undefined ? undefined : data[key];
};

const opportunityId = (data: Record<string, unknown>) =>
  integer(first(data, 'opportunity_id', 'opportunityId', 'lead_id', 'leadId', 'id'));

const columnIdOf = (data: Record<string, unknown>, keys: string[]) => integer(first(data, ...keys));

const stamp = (value: string | null) => {
  if (!value) return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
};

const primaryConversation = (lead: CrmOpportunity) =>
  lead.conversations.find(conversation => conversation.primary) ?? lead.conversations[0];

const compareOptionalAsc = (left: number | null, right: number | null) => {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return left - right;
};

const compareDescNullsLast = (left: number | null, right: number | null) => {
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return right - left;
};

const compareLeads = (incoming: CrmOpportunity, existing: CrmOpportunity, sort: LeadSort) => {
  const order = (() => {
    if (sort === 'newest') {
      return compareDescNullsLast(stamp(incoming.createdAt), stamp(existing.createdAt));
    }
    if (sort === 'oldest') {
      return compareOptionalAsc(stamp(incoming.createdAt), stamp(existing.createdAt));
    }
    if (sort === 'value') {
      return compareDescNullsLast(incoming.value, existing.value);
    }
    return compareOptionalAsc(
      stamp(primaryConversation(incoming)?.awaitingReplySince ?? null),
      stamp(primaryConversation(existing)?.awaitingReplySince ?? null),
    );
  })();
  return order || incoming.id - existing.id;
};

export const placeEnteredLead = (leads: CrmOpportunity[], lead: CrmOpportunity, sort: LeadSort) => {
  if (leads.some(item => item.id === lead.id)) {
    return {
      leads: leads.map(item => (item.id === lead.id ? lead : item)),
      added: false,
    };
  }
  const index = leads.findIndex(item => compareLeads(lead, item, sort) < 0);
  if (index < 0) return { leads: [...leads, lead], added: true };
  return {
    leads: [...leads.slice(0, index), lead, ...leads.slice(index)],
    added: true,
  };
};

const named = (value: unknown) => {
  if (value == null) return '';
  const name = record(value).name;
  return typeof name === 'string' ? name : '';
};

const patchConversation = (
  conversation: OpportunityConversation,
  data: Record<string, unknown>,
): OpportunityConversation => {
  const next = { ...conversation };
  if (has(data, 'status') && typeof data.status === 'string') next.status = data.status;
  if (has(data, 'awaiting_reply_since', 'awaitingReplySince')) {
    next.awaitingReplySince =
      text(first(data, 'awaiting_reply_since', 'awaitingReplySince')) || null;
  }
  if (has(data, 'assignee')) next.assigneeName = named(data.assignee);
  if (has(data, 'team')) next.teamName = named(data.team);
  if (has(data, 'last_reply_agent_bot', 'lastReplyAgentBot')) {
    next.botName = named(first(data, 'last_reply_agent_bot', 'lastReplyAgentBot'));
  }
  return next;
};

const patchReply = (leads: CrmOpportunity[], data: Record<string, unknown>) => {
  const conversationId = integer(first(data, 'conversation_id', 'conversationId'));
  if (conversationId == null) return null;
  let changed = false;
  const next = leads.map(lead => {
    if (!lead.conversations.some(conversation => conversation.id === conversationId)) return lead;
    changed = true;
    return {
      ...lead,
      conversations: lead.conversations.map(conversation =>
        conversation.id === conversationId ? patchConversation(conversation, data) : conversation,
      ),
    };
  });
  return changed ? next : null;
};

const patchLeadFields = (lead: CrmOpportunity, data: Record<string, unknown>): CrmOpportunity => {
  const next = { ...lead };
  if (has(data, 'name') && typeof data.name === 'string') next.name = data.name;
  if (has(data, 'title') && typeof data.title === 'string') next.title = data.title;
  if (has(data, 'currency') && typeof data.currency === 'string') next.currency = data.currency;
  if (has(data, 'email') && typeof data.email === 'string') next.email = data.email;
  if (has(data, 'value')) next.value = numberOrNull(data.value);
  if (has(data, 'phone_number', 'phoneNumber')) {
    next.phone = text(first(data, 'phone_number', 'phoneNumber'));
  }
  if (has(data, 'next_scheduled_action_at', 'nextScheduledActionAt')) {
    next.nextScheduledActionAt =
      text(first(data, 'next_scheduled_action_at', 'nextScheduledActionAt')) || null;
  }
  const unchanged =
    next.name === lead.name &&
    next.title === lead.title &&
    next.currency === lead.currency &&
    next.email === lead.email &&
    next.value === lead.value &&
    next.phone === lead.phone &&
    next.nextScheduledActionAt === lead.nextScheduledActionAt;
  return unchanged ? lead : next;
};

const mapLead = (
  leads: CrmOpportunity[],
  leadId: number,
  update: (lead: CrmOpportunity) => CrmOpportunity,
) => {
  let changed = false;
  const next = leads.map(lead => {
    if (lead.id !== leadId) return lead;
    const updated = update(lead);
    if (updated !== lead) changed = true;
    return updated;
  });
  return changed ? next : null;
};

const removeLead = (
  state: KanbanRealtimeState,
  leadId: number,
  toColumnId?: number,
): KanbanRealtimePlan => {
  const lead = state.leads.find(item => item.id === leadId);
  if (!lead) return { type: 'recount' };
  return {
    type: 'remove',
    leads: state.leads.filter(item => item.id !== leadId),
    count: Math.max(0, state.count - 1),
    counts: shiftListedCounts(state.counts, lead.stage.id, toColumnId),
  };
};

const planMove = (
  state: KanbanRealtimeState,
  data: Record<string, unknown>,
): KanbanRealtimePlan => {
  const id = opportunityId(data);
  const toColumnId = columnIdOf(data, TO_COLUMN_KEYS);
  const fromColumnId = columnIdOf(data, FROM_COLUMN_KEYS);
  if (toColumnId === state.columnId) {
    if (id == null || state.leads.some(lead => lead.id === id)) return { type: 'ignore' };
    return { type: 'enter', opportunityId: id };
  }
  if (id != null && state.leads.some(lead => lead.id === id)) {
    return removeLead(state, id, toColumnId ?? undefined);
  }
  if (fromColumnId === state.columnId || toColumnId != null) return { type: 'recount' };
  return { type: 'ignore' };
};

const planUpdate = (
  state: KanbanRealtimeState,
  data: Record<string, unknown>,
): KanbanRealtimePlan => {
  const id = opportunityId(data);
  const toColumnId = columnIdOf(data, TO_COLUMN_KEYS);
  if (id == null) return { type: 'ignore' };
  const listed = state.leads.some(lead => lead.id === id);
  if (listed && toColumnId != null && toColumnId !== state.columnId) {
    return removeLead(state, id, toColumnId);
  }
  if (listed) {
    const leads = mapLead(state.leads, id, lead => patchLeadFields(lead, data));
    return leads ? { type: 'patch', leads } : { type: 'ignore' };
  }
  if (toColumnId === state.columnId) return { type: 'enter', opportunityId: id };
  return { type: 'ignore' };
};

const planSchedule = (
  state: KanbanRealtimeState,
  data: Record<string, unknown>,
): KanbanRealtimePlan => {
  const id = integer(first(data, 'opportunity_id', 'opportunityId'));
  if (id == null || !has(data, 'next_scheduled_action_at', 'nextScheduledActionAt')) {
    return { type: 'ignore' };
  }
  const leads = mapLead(state.leads, id, lead => patchLeadFields(lead, data));
  return leads ? { type: 'patch', leads } : { type: 'ignore' };
};

export const planKanbanRealtime = (
  state: KanbanRealtimeState,
  event: KanbanRealtimeEvent,
): KanbanRealtimePlan => {
  const data = record(event.data);
  if (event.name === 'kanban.conversation_reply_updated') {
    const leads = patchReply(state.leads, data);
    return leads ? { type: 'patch', leads } : { type: 'ignore' };
  }
  if (event.name === 'kanban.scheduled_action_updated') return planSchedule(state, data);
  if (event.name === 'crm.scheduled_action.updated') return { type: 'ignore' };
  if (event.name === 'kanban.lead.moved') return planMove(state, data);
  if (event.name === 'kanban.lead.deleted') {
    const id = opportunityId(data);
    return id == null ? { type: 'recount' } : removeLead(state, id);
  }
  if (event.name === 'kanban.lead.created') {
    const id = opportunityId(data);
    const toColumnId = columnIdOf(data, TO_COLUMN_KEYS);
    if (id != null && toColumnId === state.columnId) return { type: 'enter', opportunityId: id };
    return toColumnId == null ? { type: 'ignore' } : { type: 'recount' };
  }
  if (event.name === 'kanban.lead.updated') return planUpdate(state, data);
  return { type: 'ignore' };
};
