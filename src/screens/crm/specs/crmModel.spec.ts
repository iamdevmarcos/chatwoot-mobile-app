import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import {
  adjacentColumn,
  chartArea,
  chartPolyline,
  columnCount,
  commercialAmount,
  createOpportunityIssue,
  cumulativeCounts,
  dailyCounts,
  dashboardQuery,
  hasCrmAdminAccess,
  isGiaColumn,
  isValidCpf,
  kanbanOpenable,
  leadQuery,
  leadsValue,
  listedConversations,
  lostDraftIssue,
  moveLeadLocally,
  normalizeDashboard,
  normalizeOpportunity,
  periodMonth,
  resolveMove,
  saleDraftIssue,
  shiftColumnCounts,
  stageMoveOptions,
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
  assigneeName: '',
  contactDeleted: false,
  reimported: false,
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
          assigneeName: '',
          teamName: '',
          botName: '',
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
              assigneeName: '',
              teamName: '',
              botName: '',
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
    expect(card.assigneeName).toBe('');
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

  it('keeps the commercial fields and the primary conversation', () => {
    const card = normalizeOpportunity({
      id: 8,
      product: 'texto solto',
      productItem: { name: 'CG 160' },
      serviceItem: { name: 'Revisão' },
      value: '1500.50',
      assignee: { id: 4, name: 'Lia' },
      conversations: [
        { id: 1, displayId: 0, status: 'open', primary: false, inbox: { name: 'Ignorada' } },
        { id: 2, displayId: 20, status: 'open', primary: false, inbox: { name: 'Suporte' } },
        { id: 3, displayId: 21, status: 'open', primary: true, inbox: { name: 'Vendas' } },
      ],
    });
    expect(card.product).toBe('CG 160');
    expect(card.service).toBe('Revisão');
    expect(card.value).toBe(1500.5);
    expect(card.assigneeName).toBe('Lia');
    expect(listedConversations(card).map(item => item.displayId)).toEqual([21, 20]);
    expect(listedConversations(card)[0].primary).toBe(true);
  });

  it('drops a broken amount and a missing owner', () => {
    const card = normalizeOpportunity({
      id: 8,
      value: 'abc',
      assignee: null,
      productItem: {},
      conversations: [{ id: 1, displayId: 'nope', primary: true }],
    });
    expect(card.value).toBeNull();
    expect(card.assigneeName).toBe('');
    expect(card.product).toBe('');
    expect(listedConversations(card)).toEqual([]);
    expect(commercialAmount('')).toBeNull();
    expect(commercialAmount('1.500,50')).toBe(1500.5);
    expect(commercialAmount('abc')).toBeUndefined();
    expect(kanbanOpenable(4, [{ id: 4, kanbanEnabled: false }])).toBe(false);
    expect(kanbanOpenable(4, [{ id: 4 }])).toBe(true);
    expect(kanbanOpenable(9, [])).toBe(true);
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

describe('crm layout helpers', () => {
  it('reads boards, kanban state and card badges from the api', () => {
    const dashboard = normalizeDashboard({
      inboxes: [
        { id: 3, name: 'Loja', total: 2, kanbanEnabled: false, boards: [{ id: 9, name: 'Funil' }] },
      ],
    });
    expect(dashboard.inboxes[0]).toMatchObject({
      kanbanEnabled: false,
      boards: [{ id: 9, name: 'Funil' }],
    });
    const lead = normalizeOpportunity({
      contactDeleted: true,
      externalRecords: [{ reimported: true }],
      conversations: [
        {
          id: 1,
          assignee: { name: 'Bia' },
          team: { name: 'Vendas' },
          lastReplyAgentBot: { name: 'GIA' },
        },
      ],
    });
    expect(lead).toMatchObject({ contactDeleted: true, reimported: true });
    expect(lead.conversations[0]).toMatchObject({
      assigneeName: 'Bia',
      teamName: 'Vendas',
      botName: 'GIA',
    });
  });

  it('treats administrators, ai managers and super admins as crm managers', () => {
    expect(hasCrmAdminAccess('administrator')).toBe(true);
    expect(hasCrmAdminAccess('ai_manager')).toBe(true);
    expect(hasCrmAdminAccess('agent', 'SuperAdmin')).toBe(true);
    expect(hasCrmAdminAccess('agent', 'User')).toBe(false);
  });

  it('builds the dashboard period query', () => {
    const now = new Date(2026, 11, 18, 10);
    expect(dashboardQuery('month', now)).toMatchObject({ from: '2026-12-01', to: '2026-12-18' });
    expect(dashboardQuery('last_7', now)).toMatchObject({ from: '2026-12-12', to: '2026-12-18' });
  });

  it('closes the chart line into an area', () => {
    expect(chartArea('8,40 50,10', 48)).toBe('M8,40 L8,40 L50,10 L50,40 Z');
    expect(chartArea('8,40', 48)).toBe('');
  });

  it('marks gia columns, sums values and adjusts counts', () => {
    const gia = {
      settings: { stageCategory: 'default', entryAction: { type: 'gia_campaign', enabled: true } },
    };
    expect(isGiaColumn(gia)).toBe(true);
    expect(isGiaColumn(column(1, 1))).toBe(false);
    expect(leadsValue([{ value: 10 }, { value: null }, { value: 5 }])).toBe(15);
    const shift = shiftColumnCounts({}, 2, 3);
    expect(shift).toEqual({ 2: -1, 3: 1 });
    expect(columnCount({ ...column(2, 1), leadsCount: 0 }, shift)).toBe(0);
    expect(columnCount({ ...column(3, 1), leadsCount: 4 }, shift)).toBe(5);
  });

  it('lists move options with the same locks as the web', () => {
    const board = {
      id: 1,
      name: 'Funil',
      active: true,
      inboxId: 1,
      columns: [column(2, 1), { ...column(3, 2), settings: { stageCategory: 'sales' } }],
    };
    const options = stageMoveOptions(opportunity(), board, false);
    expect(options.map(option => option.decision.kind)).toEqual(['same', 'sale']);
    const won = stageMoveOptions(opportunity({ status: 'won' }), board, false);
    expect(won.every(option => option.decision.kind === 'blocked')).toBe(true);
  });
});
