import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import { placeEnteredLead, planKanbanRealtime, type KanbanRealtimeState } from '../kanbanRealtime';
import type { CrmOpportunity, OpportunityConversation } from '../crmTypes';

const stage = (id: number): KanbanStage => ({
  id,
  name: `Etapa ${id}`,
  boardId: 3,
  boardName: 'Funil',
  settings: { stageCategory: 'default' },
});

const conversation = (id: number, awaitingReplySince: string | null): OpportunityConversation => ({
  id,
  displayId: id + 100,
  status: 'open',
  primary: true,
  inboxId: 1,
  inboxName: 'WhatsApp',
  awaitingReplySince,
  assigneeName: 'Bia',
  teamName: 'Vendas',
  botName: '',
  whatsappCloud: true,
  windowExpiresAt: null,
});

const lead = (id: number, overrides: Partial<CrmOpportunity> = {}): CrmOpportunity => ({
  id,
  inboxId: 1,
  name: `Lead ${id}`,
  title: '',
  status: 'open',
  value: id * 100,
  currency: 'BRL',
  product: '',
  service: '',
  companyName: '',
  createdAt: `2026-12-0${id}T12:00:00Z`,
  archivedAt: null,
  nextScheduledActionAt: null,
  labels: [],
  stage: stage(8),
  position: id,
  phone: '',
  email: '',
  assigneeName: '',
  contactDeleted: false,
  reimported: false,
  conversations: [conversation(id * 10, `2026-12-0${id}T10:00:00Z`)],
  events: [],
  ...overrides,
});

const state = (leads: CrmOpportunity[]): KanbanRealtimeState => ({
  columnId: 8,
  leads,
  count: leads.length,
  counts: { 8: leads.length, 9: 2 },
});

describe('kanban realtime', () => {
  const listed = [lead(1), lead(2), lead(3)];

  it('updates the waiting conversation and keeps the other cards in place', () => {
    const plan = planKanbanRealtime(state(listed), {
      name: 'kanban.conversation_reply_updated',
      data: {
        conversation_id: 20,
        status: 'open',
        awaiting_reply_since: '2026-12-19T15:00:00Z',
        assignee: { id: 4, name: 'Caio' },
        last_reply_agent_bot: null,
      },
    });

    expect(plan.type).toBe('patch');
    if (plan.type !== 'patch') return;
    expect(plan.leads.map(item => item.id)).toEqual([1, 2, 3]);
    expect(plan.leads[1].conversations[0]).toMatchObject({
      awaitingReplySince: '2026-12-19T15:00:00Z',
      assigneeName: 'Caio',
      botName: '',
    });
    expect(plan.leads[0]).toBe(listed[0]);
  });

  it('ignores a reply for a conversation that is not on screen', () => {
    expect(
      planKanbanRealtime(state(listed), {
        name: 'kanban.conversation_reply_updated',
        data: { conversation_id: 99, awaiting_reply_since: '2026-12-19T15:00:00Z' },
      }),
    ).toEqual({ type: 'ignore' });
  });

  it('updates the next follow-up on that card', () => {
    const plan = planKanbanRealtime(state(listed), {
      name: 'kanban.scheduled_action_updated',
      data: { opportunity_id: 2, next_scheduled_action_at: '2026-12-20T18:00:00Z' },
    });

    expect(plan.type).toBe('patch');
    if (plan.type !== 'patch') return;
    expect(plan.leads[1].nextScheduledActionAt).toBe('2026-12-20T18:00:00Z');
    expect(plan.leads.map(item => item.id)).toEqual([1, 2, 3]);
  });

  it('does not reload the column when a scheduled action only changes status', () => {
    expect(
      planKanbanRealtime(state(listed), {
        name: 'crm.scheduled_action.updated',
        data: { opportunity_id: 2, status: 'completed' },
      }),
    ).toEqual({ type: 'ignore' });
  });

  it('patches the value of a lead that stayed in the column', () => {
    const plan = planKanbanRealtime(state(listed), {
      name: 'kanban.lead.updated',
      data: { id: 1, value: 4800 },
    });

    expect(plan.type).toBe('patch');
    if (plan.type !== 'patch') return;
    expect(plan.leads[0].value).toBe(4800);
    expect(plan.leads.map(item => item.id)).toEqual([1, 2, 3]);
  });

  it('removes a lead that left the open column and keeps the rest', () => {
    const plan = planKanbanRealtime(state(listed), {
      name: 'kanban.lead.moved',
      data: { lead_id: 2, from_column_id: 8, to_column_id: 9 },
    });

    expect(plan).toEqual({
      type: 'remove',
      leads: [listed[0], listed[2]],
      count: 2,
      counts: { 8: 2, 9: 3 },
    });
  });

  it('asks for the card when a lead enters the open column', () => {
    expect(
      planKanbanRealtime(state(listed), {
        name: 'kanban.lead.moved',
        data: { lead_id: 40, from_column_id: 9, to_column_id: 8 },
      }),
    ).toEqual({ type: 'enter', opportunityId: 40 });
  });

  it('does not insert a lead that is already on screen', () => {
    expect(
      planKanbanRealtime(state(listed), {
        name: 'kanban.lead.moved',
        data: { lead_id: 2, to_column_id: 8 },
      }),
    ).toEqual({ type: 'ignore' });
  });

  it('recounts when a lead leaves a page that is not loaded', () => {
    expect(
      planKanbanRealtime(state(listed), {
        name: 'kanban.lead.deleted',
        data: { id: 40 },
      }),
    ).toEqual({ type: 'recount' });
  });

  it('places an entered lead by waiting time without reordering the others', () => {
    const early = lead(1, {
      conversations: [conversation(10, '2026-12-01T08:00:00Z')],
    });
    const late = lead(3, {
      conversations: [conversation(30, '2026-12-03T08:00:00Z')],
    });
    const incoming = lead(2, {
      conversations: [conversation(20, '2026-12-02T08:00:00Z')],
    });

    const placed = placeEnteredLead([early, late], incoming, 'awaiting_reply');
    expect(placed.leads.map(item => item.id)).toEqual([1, 2, 3]);
    expect(placed.added).toBe(true);
  });
});
