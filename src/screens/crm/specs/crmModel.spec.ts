import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import {
  adjacentColumn,
  chartPolyline,
  createOpportunityIssue,
  cumulativeCounts,
  dailyCounts,
  isValidCpf,
  leadQuery,
  lostDraftIssue,
  moveLeadLocally,
  normalizeDashboard,
  normalizeOpportunity,
  periodMonth,
  resolveMove,
  saleDraftIssue,
  toggleStageFilter,
  waitingClock,
} from '../crmModel';
import type { CrmOpportunity, KanbanColumn } from '../crmTypes';

const stage = (id: number, category = 'default'): KanbanStage => ({
  id,
  name: `Etapa ${id}`,
  boardId: 3,
  boardName: 'Funil',
  settings: { stageCategory: category },
});

const column = (id: number, position: number): KanbanColumn => ({
  id,
  name: `Etapa ${id}`,
  color: '#1F93FF',
  position,
  settings: { stageCategory: 'default' },
  leadsCount: 0,
});

const opportunity = (overrides: Partial<CrmOpportunity> = {}): CrmOpportunity => ({
  id: 8,
  inboxId: 1,
  name: 'Ana',
  title: 'CB 300',
  status: 'open',
  value: 1200,
  currency: 'BRL',
  product: '',
  service: '',
  companyName: '',
  createdAt: '2026-12-01T12:00:00Z',
  archivedAt: null,
  nextScheduledActionAt: null,
  labels: [],
  stage: stage(2),
  position: 1,
  phone: '',
  email: '',
  conversations: [],
  events: [],
  ...overrides,
});

describe('crm dashboard', () => {
  const days = [
    { date: '2026-12-01', count: 4, stageCounts: { '2': 3, '5': 1 } },
    { date: '2026-12-02', count: 2, stageCounts: { '2': 0, '5': 2 } },
  ];

  it('sums every stage and builds a cumulative series', () => {
    expect(dailyCounts(days, [])).toEqual([4, 2]);
    expect(cumulativeCounts([4, 2])).toEqual([4, 6]);
  });

  it('filters the series by the selected stages and ignores unknown ids', () => {
    expect(dailyCounts(days, ['5', '9'])).toEqual([1, 2]);
    expect(toggleStageFilter(['5'], 5)).toEqual([]);
    expect(toggleStageFilter(['5'], 2)).toEqual(['5', '2']);
  });

  it('reads the dashboard payload and labels the month in UTC', () => {
    const dashboard = normalizeDashboard({
      period: { start: '2026-12-01', end: '2026-12-07' },
      inboxes: [{ id: 1, name: 'WhatsApp', total: 3, stages: [{ id: 2, name: 'Novo', count: 3 }] }],
      newOpportunities: days,
    });
    expect(dashboard.inboxes[0].stages[0].name).toBe('Novo');
    expect(periodMonth(dashboard.period.start, 'pt-BR')).toMatch(/dezembro de 2026/i);
    expect(periodMonth('', 'pt-BR')).toBe('');
  });

  it('draws nothing when the chart has no room', () => {
    expect(chartPolyline([1, 2], 10, 40)).toBe('');
    expect(chartPolyline([], 200, 80)).toBe('');
    const line = chartPolyline([0, 4], 100, 40);
    expect(line.startsWith('8,')).toBe(true);
    expect(line).toContain('92,');
  });
});

describe('crm movement', () => {
  it('moves a lead straight to the next open stage', () => {
    expect(resolveMove(opportunity(), stage(4), false)).toEqual({ kind: 'direct' });
    expect(adjacentColumn([column(2, 0), column(4, 1)], 2, 1)?.id).toBe(4);
    expect(adjacentColumn([column(2, 0)], 2, 1)).toBeNull();
  });

  it('asks for sale or loss data before those stages', () => {
    expect(resolveMove(opportunity(), stage(9, 'sales'), false).kind).toBe('sale');
    expect(resolveMove(opportunity(), stage(9, 'sales_lost'), false).kind).toBe('lost');
    expect(saleDraftIssue(stage(9, 'sales'), { full_name: 'Ana' }, ['full_name', 'document'])).toBe(
      'missing',
    );
    expect(saleDraftIssue(stage(9, 'sales_BR'), { document: '11111111111' }, ['document'])).toBe(
      'cpf',
    );
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(lostDraftIssue('other', '   ')).toBe('notes');
    expect(lostDraftIssue('price', 'x'.repeat(501))).toBe('length');
    expect(lostDraftIssue('price', 'caro')).toBeNull();
  });

  it('blocks archived, completed sales and GIA stages', () => {
    expect(
      resolveMove(opportunity({ archivedAt: '2026-12-01T00:00:00Z' }), stage(4), true),
    ).toEqual({
      kind: 'blocked',
      reason: 'archived',
    });
    expect(resolveMove(opportunity({ status: 'won' }), stage(4), false)).toEqual({
      kind: 'blocked',
      reason: 'sale_locked',
    });
    expect(resolveMove(opportunity({ status: 'won' }), stage(4), true).kind).toBe('direct');
    expect(
      resolveMove(
        opportunity(),
        { ...stage(7), settings: { entryAction: { type: 'gia_campaign', enabled: true } } },
        false,
      ),
    ).toEqual({ kind: 'blocked', reason: 'gia_locked' });
    expect(resolveMove(opportunity(), stage(2), false).kind).toBe('same');
  });

  it('keeps the lead on the destination column after a local move', () => {
    const lead = opportunity();
    const pages = moveLeadLocally({ 2: [lead], 4: [] }, lead, stage(4));
    expect(pages[2]).toEqual([]);
    expect(pages[4][0].stage.id).toBe(4);
  });
});

describe('crm cards', () => {
  it('counts how long the customer has been waiting', () => {
    const now = new Date('2026-12-07T15:00:00Z');
    const waiting = opportunity({
      conversations: [
        {
          id: 1,
          displayId: 44,
          status: 'open',
          primary: true,
          inboxName: 'WhatsApp',
          awaitingReplySince: '2026-12-07T12:10:00Z',
        },
      ],
    });
    expect(waitingClock(waiting, now)).toEqual({
      kind: 'hours',
      hours: 2,
      minutes: 50,
      alert: true,
    });
    expect(
      waitingClock(
        opportunity({
          conversations: [
            {
              id: 1,
              displayId: 44,
              status: 'resolved',
              primary: true,
              inboxName: 'WhatsApp',
              awaitingReplySince: '2026-12-07T12:10:00Z',
            },
          ],
        }),
        now,
      ),
    ).toBeNull();
  });

  it('normalizes a board card and rejects an incomplete create form', () => {
    const card = normalizeOpportunity({
      id: 8,
      name: 'Ana',
      title: '',
      value: '1500.5',
      kanbanInfo: {
        columnId: 2,
        columnName: 'Novo',
        boardId: 3,
        boardName: 'Funil',
        kanbanPosition: 4,
      },
      labels: [{ id: 1, title: 'Quente' }],
    });
    expect(card.value).toBe(1500.5);
    expect(card.stage.name).toBe('Novo');
    expect(card.labels[0].title).toBe('Quente');
    expect(
      createOpportunityIssue({
        name: 'Ana',
        phone: '+55 11 98888-7777',
        email: '',
        title: '',
        value: '',
      }),
    ).toBeNull();
    expect(
      createOpportunityIssue({ name: '  ', phone: '11988887777', email: '', title: '', value: '' }),
    ).toBe('name');
    expect(
      createOpportunityIssue({ name: 'Ana', phone: '123', email: '', title: '', value: '' }),
    ).toBe('phone');
    expect(
      createOpportunityIssue({
        name: 'Ana',
        phone: '11988887777',
        email: 'ana',
        title: '',
        value: '',
      }),
    ).toBe('email');
    expect(
      createOpportunityIssue({
        name: 'Ana',
        phone: '11988887777',
        email: '',
        title: '',
        value: '1.500,50',
      }),
    ).toBeNull();
    expect(
      createOpportunityIssue({
        name: 'Ana',
        phone: '11988887777',
        email: '',
        title: '',
        value: 'abc',
      }),
    ).toBe('value');
  });

  it('builds the listing query and drops empty search', () => {
    expect(
      leadQuery({
        boardId: 3,
        columnId: 2,
        page: 1,
        search: '  ana  ',
        sort: 'value',
        range: 'week',
      }),
    ).toMatchObject({
      board_id: 3,
      column_id: 2,
      q: 'ana',
      sort_by: 'value',
      sort_direction: 'desc',
      date_range: 'week',
    });
    expect(
      leadQuery({ boardId: 3, page: 2, search: '', sort: 'newest', range: 'all', archived: true })
        .archived,
    ).toBe('true');
  });
});
