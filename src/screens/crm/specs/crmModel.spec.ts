import type { KanbanStage } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import {
  adjacentColumn,
  chartArea,
  chartDayLabel,
  chartPoints,
  chartPolyline,
  chartStageFilter,
  nearestPointIndex,
  columnCount,
  commercialAmount,
  formatBrl,
  maskBrlInput,
  createOpportunityIssue,
  contactPhoneForApi,
  contactPhoneInput,
  newContactIssue,
  cumulativeCounts,
  dailyCounts,
  advancedFilterCount,
  customRangeIssue,
  dashboardQuery,
  emptyAdvancedFilters,
  hasCrmAdminAccess,
  inboxesForFilter,
  isGiaColumn,
  isOfficialWhatsappInbox,
  isValidCpf,
  kanbanOpenable,
  leadQuery,
  leadsValue,
  listedConversations,
  lostDraftIssue,
  moveLeadLocally,
  normalizeDashboard,
  normalizeOpportunity,
  normalizeSchedulesPage,
  followUpRows,
  periodRangeLabel,
  scheduleQueuePreviewQuery,
  scheduleQueueQuery,
  resolveMove,
  saleDraftIssue,
  scopedDailyCounts,
  shiftColumnCounts,
  stageMoveOptions,
  toggleStageFilter,
  waitingClock,
} from '../crmModel';
import type { CrmOpportunity, KanbanColumn, ScheduledActionItem } from '../crmTypes';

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
  sourceSettings: {},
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

  it('keeps one inbox and limits the chart to its stages', () => {
    const inboxes = [
      { id: 1, stages: [{ id: 2 }, { id: 5 }] },
      { id: 4, stages: [{ id: 9 }] },
    ];
    expect(inboxesForFilter(inboxes, null)).toHaveLength(2);
    expect(inboxesForFilter(inboxes, 4).map(inbox => inbox.id)).toEqual([4]);
    expect(chartStageFilter(inboxes, null, ['2'])).toEqual({ stageIds: ['2'], scoped: false });
    expect(chartStageFilter(inboxes, 1, [])).toEqual({ stageIds: ['2', '5'], scoped: true });
    expect(chartStageFilter(inboxes, 1, ['2', '9'])).toEqual({ stageIds: ['2'], scoped: true });
    expect(scopedDailyCounts(days, [], true)).toEqual([0, 0]);
    expect(scopedDailyCounts(days, ['5'], true)).toEqual([1, 2]);
  });

  it('filters the series by the selected stages and ignores unknown ids', () => {
    expect(dailyCounts(days, ['5', '9'])).toEqual([1, 2]);
    expect(toggleStageFilter(['5'], 5)).toEqual([]);
    expect(toggleStageFilter(['5'], 2)).toEqual(['5', '2']);
  });

  it('reads the dashboard payload and labels the same date range as the web', () => {
    const dashboard = normalizeDashboard({
      period: { start: '2026-12-01', end: '2026-12-19' },
      inboxes: [
        {
          id: 1,
          name: 'WhatsApp',
          provider: 'whatsapp_cloud',
          total: 3,
          stages: [{ id: 2, name: 'Novo', count: 3 }],
        },
        { id: 2, name: 'Avisa', provider: 'avisa' },
      ],
      newOpportunities: days,
    });
    expect(dashboard.inboxes[0].stages[0].name).toBe('Novo');
    expect(dashboard.inboxes[0].provider).toBe('whatsapp_cloud');
    expect(isOfficialWhatsappInbox(dashboard.inboxes[0].provider)).toBe(true);
    expect(isOfficialWhatsappInbox(dashboard.inboxes[1].provider)).toBe(false);
    expect(isOfficialWhatsappInbox('')).toBe(false);
    expect(periodRangeLabel(dashboard.period.start, dashboard.period.end, 'pt-BR')).toBe(
      '1º de dezembro até 19 de dezembro',
    );
    expect(periodRangeLabel('2026-12-19', '2026-12-19', 'pt-BR')).toBe('19 de dezembro');
    expect(periodRangeLabel('2026-11-28', '2026-12-19', 'en')).toBe('November 28 – December 19');
    expect(periodRangeLabel('', '2026-12-19', 'pt-BR')).toBe('');
    expect(periodRangeLabel('2026-12-01', 'nope', 'pt-BR')).toBe('');
  });

  it('draws nothing when the chart has no room', () => {
    expect(chartPolyline([1, 2], 10, 40)).toBe('');
    expect(chartPolyline([], 200, 80)).toBe('');
    const line = chartPolyline([0, 4], 100, 40);
    expect(line.startsWith('8,')).toBe(true);
    expect(line).toContain('92,');
  });

  it('finds the point closest to a touch', () => {
    const points = chartPoints([1, 2, 3], 100, 40);
    expect(points.map(point => point.x)).toEqual([8, 50, 92]);
    expect(nearestPointIndex(points, 0)).toBe(0);
    expect(nearestPointIndex(points, 60)).toBe(1);
    expect(nearestPointIndex(points, 99)).toBe(2);
    expect(nearestPointIndex([], 10)).toBe(-1);
  });

  it('labels a chart day without shifting the timezone', () => {
    expect(chartDayLabel('2026-12-08', 'pt-BR')).toMatch(/08 de dez/i);
    expect(chartDayLabel('', 'pt-BR')).toBe('');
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
          inboxId: 1,
          inboxName: 'WhatsApp',
          awaitingReplySince: '2026-12-07T12:10:00Z',
          assigneeName: '',
          teamName: '',
          botName: '',
          whatsappCloud: false,
          windowExpiresAt: null,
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
              inboxId: 1,
              inboxName: 'WhatsApp',
              awaitingReplySince: '2026-12-07T12:10:00Z',
              assigneeName: '',
              teamName: '',
              botName: '',
              whatsappCloud: false,
              windowExpiresAt: null,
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
    expect(commercialAmount('R$ 1.500,50')).toBe(1500.5);
    expect(commercialAmount('abc')).toBeUndefined();
    expect(maskBrlInput('150050')).toBe('R$ 1.500,50');
    expect(maskBrlInput('R$ 1')).toBe('R$ 0,01');
    expect(formatBrl(1500.5)).toBe('R$ 1.500,50');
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
    const filters = emptyAdvancedFilters();
    filters.labels = ['cliente'];
    filters.waitingMinutes = '15';
    filters.lastReplyBot = true;
    expect(advancedFilterCount(filters)).toBe(3);
    expect(
      leadQuery({
        boardId: 3,
        columnId: 2,
        page: 1,
        search: '',
        sort: 'newest',
        range: 'all',
        filters,
      }),
    ).toMatchObject({
      conversation_labels: ['cliente'],
      waiting_minutes: '15',
      last_reply_bot: 'true',
    });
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
      provider: '',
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
          isWhatsappCloud: true,
          whatsappWindowExpiresAt: '2026-12-19T12:00:00Z',
          inbox: { id: 4, name: 'Loja' },
        },
      ],
    });
    expect(lead).toMatchObject({ contactDeleted: true, reimported: true });
    expect(lead.conversations[0]).toMatchObject({
      assigneeName: 'Bia',
      teamName: 'Vendas',
      botName: 'GIA',
      inboxId: 4,
      whatsappCloud: true,
      windowExpiresAt: '2026-12-19T12:00:00Z',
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
    expect(dashboardQuery('custom', now, { from: '2026-01-02', to: '2026-02-10' })).toMatchObject({
      from: '2026-01-02',
      to: '2026-02-10',
    });
    expect(dashboardQuery('custom', now, null)).toMatchObject({
      from: '2026-12-01',
      to: '2026-12-18',
    });
    expect(customRangeIssue('2026-12-01', '2026-12-19')).toBeNull();
    expect(customRangeIssue('2025-12-19', '2026-12-19')).toBeNull();
    expect(customRangeIssue('2026-12-19', '2026-12-01')).toBe('order');
    expect(customRangeIssue('2025-12-19', '2026-12-20')).toBe('span');
    expect(customRangeIssue('2026-02-31', '2026-03-01')).toBe('order');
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

const scheduled = (overrides: Partial<ScheduledActionItem> = {}): ScheduledActionItem => ({
  id: 1,
  opportunityId: 9,
  status: 'pending',
  scheduledAt: '2026-12-20T15:00:00Z',
  privateNote: '',
  customerMessage: '',
  failureReason: '',
  contactName: 'Ana',
  title: 'Retorno',
  stageName: 'Negociação',
  inboxName: 'Loja',
  ...overrides,
});

describe('crm schedules page', () => {
  it('reads mixed messages and appointments from the combined payload', () => {
    const page = normalizeSchedulesPage({
      data: [
        {
          kind: 'message',
          id: 3,
          salesOpportunityId: 9,
          status: 'pending',
          scheduledAt: '2026-12-20T12:00:00Z',
          customerMessage: 'Oi',
          opportunity: {
            id: 9,
            contactName: 'Ana',
            title: 'Retorno',
            inbox: { id: 2, name: 'Loja' },
            stage: { id: 4, name: 'Novo' },
            boardName: 'Vendas',
            boardId: 5,
          },
        },
        {
          kind: 'appointment',
          id: 8,
          salesOpportunityId: 9,
          status: 'pending',
          startsAt: '2026-12-21T12:00:00Z',
          endsAt: '2026-12-21T13:00:00Z',
          name: 'Visita',
          opportunity: { id: 9, contactName: 'Ana', title: 'Retorno' },
        },
      ],
      meta: { nextPage: 2, summary: { total: 2, pending: 2, overdue: 0, failed: 0 } },
      filters: { inboxes: [{ id: 2, name: 'Loja' }], assignees: [], schedulingInboxes: [] },
    });
    expect(page.records.map(record => record.kind)).toEqual(['message', 'appointment']);
    expect(page.nextPage).toBe(2);
    expect(page.filters?.inboxes[0]).toEqual({ id: 2, name: 'Loja' });
  });

  it('treats a payload without records as an empty page', () => {
    expect(normalizeSchedulesPage({})).toMatchObject({
      records: [],
      nextPage: null,
      summary: { total: 0, pending: 0, overdue: 0, failed: 0 },
    });
  });
});

describe('crm follow-up queue', () => {
  const now = new Date('2026-12-20T12:00:00Z');

  it('asks for the same window as the scheduled list, with a short preview', () => {
    const summary = scheduleQueueQuery(now);
    const preview = scheduleQueuePreviewQuery(now);
    expect(summary.start_at).toBe(preview.start_at);
    expect(summary.end_at).toBe(preview.end_at);
    expect(Date.parse(summary.end_at) - Date.parse(summary.start_at)).toBe(37 * 86_400_000);
    expect(summary.per_page).toBe('1');
    expect(preview).toMatchObject({ status: 'pending', per_page: '3' });
  });

  it('keeps the next pending follow-ups and marks the late ones', () => {
    const rows = followUpRows(
      [
        scheduled({ id: 1, scheduledAt: '2026-12-20T09:00:00Z' }),
        scheduled({ id: 2, status: 'failed', scheduledAt: '2026-12-19T09:00:00Z' }),
        scheduled({ id: 3, opportunityId: 0, scheduledAt: '2026-12-20T08:00:00Z' }),
        scheduled({ id: 4, scheduledAt: '2026-12-21T09:00:00Z' }),
        scheduled({ id: 5, scheduledAt: '2026-12-22T09:00:00Z' }),
        scheduled({ id: 6, scheduledAt: '2026-12-23T09:00:00Z' }),
      ],
      now,
    );
    expect(rows.map(row => [row.action.id, row.overdue])).toEqual([
      [1, true],
      [4, false],
      [5, false],
    ]);
  });
});

describe('new opportunity contact', () => {
  it('asks for a name before a phone, and a real phone before a broken email', () => {
    expect(newContactIssue({ name: ' ', phone: '', email: '' })).toBe('name');
    expect(newContactIssue({ name: 'Ana', phone: '', email: '' })).toBe('phone');
    expect(newContactIssue({ name: 'Ana', phone: '123', email: '' })).toBe('phone_invalid');
    expect(newContactIssue({ name: 'Ana', phone: '88978117971', email: 'a@b' })).toBe('email');
    expect(newContactIssue({ name: 'Ana', phone: '(88) 97811-7971', email: 'a@b.com' })).toBeNull();
  });

  it('sends a Brazilian number the way the +55 field shows it', () => {
    expect(contactPhoneForApi('88 97811-7971')).toBe('+5588978117971');
    expect(contactPhoneForApi('+55 88 97811-7971')).toBe('+5588978117971');
    expect(contactPhoneForApi('5511987654321')).toBe('+5511987654321');
    expect(contactPhoneForApi('55999999999')).toBe('+5555999999999');
    expect(contactPhoneInput('+55 88 97811-7971')).toBe('88 97811-7971');
    expect(contactPhoneInput('55999999999')).toBe('55999999999');
  });
});
