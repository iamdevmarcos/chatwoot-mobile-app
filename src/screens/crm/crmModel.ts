import {
  isGiaStageLocked,
  isLostStage,
  isSaleLocked,
  isSaleStage,
  stageCategory,
} from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type { KanbanStage, StageSettings } from '@/screens/chat-screen/side-panels/sidePanelTypes';

import type {
  CreateOpportunityInput,
  CrmDashboard,
  CrmOpportunity,
  DailyOpportunity,
  DashboardInbox,
  DashboardPeriod,
  DashboardRange,
  DashboardStage,
  KanbanBoard,
  KanbanColumn,
  KanbanAdvancedFilters,
  LeadRange,
  LeadSort,
  MoveBlock,
  MoveKind,
  OpportunityConversation,
  OpportunityEvent,
  OpportunityLabel,
  OpportunityPage,
  ScheduleAppointment,
  ScheduleFilters,
  ScheduleMessage,
  ScheduleOpportunity,
  ScheduleRecord,
  ScheduledActionItem,
  ScheduledActionsPage,
  SchedulesPage,
  WaitingClock,
} from './crmTypes';

const CHART_PADDING = 8;
const WAITING_ALERT_MINUTES = 5;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const MS_PER_MINUTE = 60_000;
const PHONE_MIN_DIGITS = 10;
const PHONE_MAX_DIGITS = 15;
const SEARCH_LIMIT = 100;
const LOST_NOTES_LIMIT = 500;
const CPF_LENGTH = 11;
const CPF_WEIGHT_FIRST = 10;
const CPF_WEIGHT_SECOND = 11;
const PAGE_SIZE = 12;
const DEFAULT_CURRENCY = 'BRL';
const DEFAULT_STAGE_COLOR = '#1F93FF';
const SCHEDULE_LOOKBACK_DAYS = 7;
const SCHEDULE_LOOKAHEAD_DAYS = 30;
const DAY_MS = 86_400_000;
const MINUTES_PER_OFFSET_HOUR = -60;
const ISO_DATE_LENGTH = 10;
const GIA_ENTRY_ACTION = 'gia_campaign';
const WHATSAPP_CLOUD_PROVIDER = 'whatsapp_cloud';
const CRM_ADMIN_ROLES = ['administrator', 'ai_manager'];
const PERIOD_DAYS: Record<Exclude<DashboardPeriod, 'month' | 'custom'>, number> = {
  last_7: 7,
  last_30: 30,
  last_90: 90,
};
const MAX_DASHBOARD_SPAN_DAYS = 365;

const SORT_QUERY: Record<LeadSort, { sortBy?: string; sortDirection?: string }> = {
  awaiting_reply: { sortBy: 'awaiting_reply_since', sortDirection: 'asc' },
  newest: { sortBy: 'created_at', sortDirection: 'desc' },
  oldest: { sortBy: 'created_at', sortDirection: 'asc' },
  value: { sortBy: 'value', sortDirection: 'desc' },
};

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const numberOrNull = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value)))
    return Number(value);
  return null;
};

const integer = (value: unknown, fallback = 0) => {
  const parsed = numberOrNull(value);
  return parsed === null ? fallback : parsed;
};

const stageSettings = (value: unknown): StageSettings => {
  const settings = record(value);
  const entry = record(settings.entryAction);
  const required = record(settings.saleRequiredFields);
  const saleRequiredFields = Object.fromEntries(
    Object.entries(required).filter(
      (entryPair): entryPair is [string, boolean] => typeof entryPair[1] === 'boolean',
    ),
  );
  return {
    stageCategory: text(settings.stageCategory) || 'default',
    entryAction: text(entry.type)
      ? { type: text(entry.type), enabled: entry.enabled === true }
      : undefined,
    saleRequiredFields,
  };
};

export const stageFromParts = (
  id: number,
  name: string,
  color: string,
  boardId: number,
  boardName: string,
  settings: StageSettings,
): KanbanStage => ({
  id,
  name,
  color: color || undefined,
  boardId,
  boardName,
  settings,
});

const stageFromInfo = (info: Record<string, unknown>): KanbanStage =>
  stageFromParts(
    integer(info.columnId),
    text(info.columnName),
    text(info.columnColor) || DEFAULT_STAGE_COLOR,
    integer(info.boardId),
    text(info.boardName),
    stageSettings(info.settings),
  );

const labelsOf = (value: unknown): OpportunityLabel[] =>
  list(value)
    .map(item => {
      const label = record(item);
      const title = text(label.title);
      if (!title) return null;
      return {
        id: typeof label.id === 'number' || typeof label.id === 'string' ? label.id : title,
        title,
        color: text(label.color) || null,
      };
    })
    .filter((label): label is OpportunityLabel => label !== null);

const conversationsOf = (value: unknown): OpportunityConversation[] =>
  list(value).map(item => {
    const conversation = record(item);
    const inbox = record(conversation.inbox);
    return {
      id: integer(conversation.id),
      displayId: integer(conversation.displayId),
      status: text(conversation.status),
      primary: conversation.primary === true,
      inboxId: integer(inbox.id),
      inboxName: text(inbox.name),
      awaitingReplySince: text(conversation.awaitingReplySince) || null,
      assigneeName: text(record(conversation.assignee).name),
      teamName: text(record(conversation.team).name),
      botName: text(record(conversation.lastReplyAgentBot).name),
      whatsappCloud: conversation.isWhatsappCloud === true,
      windowExpiresAt: text(conversation.whatsappWindowExpiresAt) || null,
    };
  });

const eventsOf = (value: unknown): OpportunityEvent[] =>
  list(value).map(item => {
    const event = record(item);
    const user = record(event.user);
    return {
      id: integer(event.id),
      eventType: text(event.eventType),
      content: text(event.content),
      createdAt: text(event.createdAt),
      userName: text(user.name),
    };
  });

export const normalizeOpportunity = (value: unknown): CrmOpportunity => {
  const opportunity = record(value);
  const contact = record(opportunity.contactDetails);
  const productItem = record(opportunity.productItem);
  const serviceItem = record(opportunity.serviceItem);
  const info = record(opportunity.kanbanInfo);
  return {
    id: integer(opportunity.id),
    inboxId: integer(opportunity.inboxId),
    name: text(opportunity.name),
    title: text(opportunity.title),
    status: text(opportunity.status) || 'open',
    value: numberOrNull(opportunity.value),
    currency: text(opportunity.currency) || DEFAULT_CURRENCY,
    product: text(productItem.name) || text(opportunity.product),
    service: text(serviceItem.name) || text(opportunity.service),
    companyName: text(contact.companyName),
    createdAt: text(opportunity.createdAt) || null,
    archivedAt: text(opportunity.archivedAt) || null,
    nextScheduledActionAt: text(opportunity.nextScheduledActionAt) || null,
    labels: labelsOf(opportunity.labels),
    stage: stageFromInfo(info),
    position: integer(info.kanbanPosition),
    phone: text(opportunity.phoneNumber),
    email: text(opportunity.email),
    assigneeName: text(record(opportunity.assignee).name),
    contactDeleted: opportunity.contactDeleted === true,
    reimported: list(opportunity.externalRecords).some(item => record(item).reimported === true),
    conversations: conversationsOf(opportunity.conversations),
    events: eventsOf(opportunity.events),
  };
};

const stagesOf = (value: unknown): DashboardStage[] =>
  list(value).map(item => {
    const stage = record(item);
    return {
      id: integer(stage.id),
      name: text(stage.name),
      color: text(stage.color) || DEFAULT_STAGE_COLOR,
      count: integer(stage.count),
    };
  });

export const normalizeDashboard = (value: unknown): CrmDashboard => {
  const payload = record(value);
  const period = record(payload.period);
  const inboxes: DashboardInbox[] = list(payload.inboxes).map(item => {
    const inbox = record(item);
    return {
      id: integer(inbox.id),
      name: text(inbox.name),
      provider: text(inbox.provider),
      total: integer(inbox.total),
      kanbanEnabled: inbox.kanbanEnabled !== false,
      boards: list(inbox.boards).map(entry => {
        const board = record(entry);
        return { id: integer(board.id), name: text(board.name) };
      }),
      stages: stagesOf(inbox.stages),
    };
  });
  const newOpportunities: DailyOpportunity[] = list(payload.newOpportunities).map(item => {
    const day = record(item);
    const counts = record(day.stageCounts);
    const stageCounts: Record<string, number> = {};
    Object.entries(counts).forEach(([stageId, count]) => {
      stageCounts[stageId] = integer(count);
    });
    return { date: text(day.date), count: integer(day.count), stageCounts };
  });
  return {
    period: { start: text(period.start), end: text(period.end) },
    inboxes,
    newOpportunities,
  };
};

export const normalizeBoard = (value: unknown): KanbanBoard => {
  const board = record(value);
  const columns: KanbanColumn[] = list(board.columns)
    .map(item => {
      const column = record(item);
      return {
        id: integer(column.id),
        name: text(column.name),
        color: text(column.color) || DEFAULT_STAGE_COLOR,
        position: integer(column.position),
        settings: stageSettings(column.settings),
        sourceSettings: record(column.settings),
        leadsCount: integer(column.leadsCount ?? record(column.metrics).leadsCount),
      };
    })
    .sort((left, right) => left.position - right.position || left.id - right.id);
  return {
    id: integer(board.id),
    name: text(board.name),
    active: board.active !== false,
    inboxId: integer(board.inboxId),
    restrictProducts: record(board.settings).restrictProductsAndServices === true,
    columns,
  };
};

export const normalizeOpportunityPage = (value: unknown): OpportunityPage => {
  const payload = record(value);
  const meta = record(payload.meta);
  return {
    opportunities: list(payload.data).map(normalizeOpportunity),
    page: integer(meta.currentPage, 1),
    totalPages: integer(meta.totalPages),
    count: integer(meta.count),
  };
};

export const normalizeScheduledActions = (value: unknown): ScheduledActionsPage => {
  const payload = record(value);
  const meta = record(payload.meta);
  const summary = record(meta.summary);
  const actions: ScheduledActionItem[] = list(payload.data).map(item => {
    const action = record(item);
    const opportunity = record(action.opportunity);
    const stage = record(opportunity.stage);
    const inbox = record(opportunity.inbox);
    return {
      id: integer(action.id),
      opportunityId: integer(action.salesOpportunityId) || integer(opportunity.id),
      status: text(action.status),
      scheduledAt: text(action.scheduledAt),
      privateNote: text(action.privateNote),
      customerMessage: text(action.customerMessage),
      failureReason: text(action.failureReason),
      contactName: text(opportunity.contactName),
      title: text(opportunity.title),
      stageName: text(stage.name),
      inboxName: text(inbox.name),
    };
  });
  return {
    actions,
    summary: {
      total: integer(summary.total),
      pending: integer(summary.pending),
      overdue: integer(summary.overdue),
      failed: integer(summary.failed),
    },
  };
};

const normalizeScheduleOpportunity = (value: unknown): ScheduleOpportunity => {
  const opportunity = record(value);
  const inbox = record(opportunity.inbox);
  const stage = record(opportunity.stage);
  const assignee = record(opportunity.assignee);
  return {
    id: integer(opportunity.id),
    title: text(opportunity.title),
    contactName: text(opportunity.contactName),
    createdAt: text(opportunity.createdAt),
    inboxId: integer(inbox.id),
    inboxName: text(inbox.name),
    boardId: integer(opportunity.boardId),
    boardName: text(opportunity.boardName),
    stageId: integer(stage.id),
    stageName: text(stage.name),
    assigneeId: integer(assignee.id),
    assigneeName: text(assignee.name),
    labels: list(opportunity.labels).map(item => {
      const label = record(item);
      return {
        id:
          typeof label.id === 'number' || typeof label.id === 'string'
            ? label.id
            : text(label.title),
        title: text(label.title) || text(label.name),
        color: text(label.color) || null,
      };
    }),
  };
};

const templateParamsOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export const normalizeScheduleMessage = (
  value: unknown,
  opportunity?: ScheduleOpportunity,
): ScheduleMessage => {
  const action = record(value);
  const nested = opportunity ?? normalizeScheduleOpportunity(action.opportunity);
  const context = record(action.conversationContext);
  const appointment = record(action.crmAppointment);
  const createdBy = record(action.createdBy);
  return {
    kind: 'message',
    id: integer(action.id),
    opportunityId: integer(action.salesOpportunityId) || nested.id,
    status: text(action.status),
    scheduledAt: text(action.scheduledAt),
    privateNote: text(action.privateNote),
    customerMessage: text(action.customerMessage),
    failureReason: text(action.failureReason),
    reopenConversation: action.reopenConversation !== false,
    templateParams: templateParamsOf(action.templateParams),
    executedAt: text(action.executedAt),
    cancelledAt: text(action.cancelledAt),
    createdByName: text(createdBy.name),
    conversationDisplayId: integer(action.conversationDisplayId),
    appointmentId: integer(action.crmAppointmentId) || integer(appointment.id),
    appointmentName: text(appointment.name),
    minutesBefore: integer(action.minutesBefore),
    whatsappCloud: context.isWhatsappCloud === true,
    windowExpiresAt: text(context.whatsappWindowExpiresAt) || null,
    inboxId: integer(context.inboxId) || nested.inboxId,
    opportunity: nested,
  };
};

export const normalizeScheduleAppointment = (value: unknown): ScheduleAppointment => {
  const appointment = record(value);
  const opportunity = normalizeScheduleOpportunity(appointment.opportunity);
  const createdBy = record(appointment.createdBy);
  const startsAt = text(appointment.startsAt) || text(appointment.scheduledAt);
  return {
    kind: 'appointment',
    id: integer(appointment.id),
    opportunityId: integer(appointment.salesOpportunityId) || opportunity.id,
    status: text(appointment.status),
    scheduledAt: startsAt,
    startsAt,
    endsAt: text(appointment.endsAt),
    name: text(appointment.name),
    description: text(appointment.description),
    cancelledAt: text(appointment.cancelledAt),
    createdByName: text(createdBy.name),
    reminders: list(appointment.reminders).map(item => normalizeScheduleMessage(item, opportunity)),
    opportunity,
  };
};

const isAppointmentPayload = (value: Record<string, unknown>) =>
  text(value.kind) === 'appointment' || Boolean(text(value.startsAt));

export const normalizeScheduleRecord = (value: unknown): ScheduleRecord => {
  const item = record(value);
  return isAppointmentPayload(item)
    ? normalizeScheduleAppointment(item)
    : normalizeScheduleMessage(item);
};

export const normalizeOpportunityAppointments = (value: unknown): ScheduleAppointment[] =>
  list(record(value).data).map(normalizeScheduleAppointment);

export const findSidebarScheduleMessage = (
  value: unknown,
  opportunityId: number,
  actionId: number,
  opportunity: ScheduleOpportunity,
): ScheduleMessage | null => {
  const payload = record(value);
  const match = list(payload.opportunities).find(
    item => integer(record(item).id) === opportunityId,
  );
  if (!match) return null;
  const action = list(record(match).scheduledActions).find(
    item => integer(record(item).id) === actionId,
  );
  return action ? normalizeScheduleMessage(action, opportunity) : null;
};

const normalizeScheduleFilters = (value: unknown): ScheduleFilters | null => {
  if (!value || typeof value !== 'object') return null;
  const filters = record(value);
  const option = (item: unknown) => {
    const row = record(item);
    return { id: integer(row.id), name: text(row.name) };
  };
  return {
    inboxes: list(filters.inboxes).map(option),
    assignees: list(filters.assignees).map(option),
    schedulingInboxes: list(filters.schedulingInboxes).map(item => {
      const inbox = record(item);
      return {
        id: integer(inbox.id),
        name: text(inbox.name),
        kanbanEnabled: inbox.kanbanEnabled === true,
        hasBoard: inbox.hasBoard === true,
      };
    }),
  };
};

export const normalizeSchedulesPage = (value: unknown): SchedulesPage => {
  const payload = record(value);
  const meta = record(payload.meta);
  const summary = record(meta.summary);
  const nextPage = numberOrNull(meta.nextPage);
  return {
    records: list(payload.data).map(normalizeScheduleRecord),
    summary: {
      total: integer(summary.total),
      pending: integer(summary.pending),
      overdue: integer(summary.overdue),
      failed: integer(summary.failed),
    },
    nextPage: nextPage && nextPage > 0 ? nextPage : null,
    filters: payload.filters ? normalizeScheduleFilters(payload.filters) : null,
  };
};

export const toggleStageFilter = (selected: string[], stageId: number) => {
  const id = String(stageId);
  return selected.includes(id) ? selected.filter(item => item !== id) : [...selected, id];
};

export const dailyCounts = (days: DailyOpportunity[], selectedStageIds: string[]) =>
  days.map(day => {
    if (!selectedStageIds.length) return day.count;
    return selectedStageIds.reduce((total, stageId) => total + (day.stageCounts[stageId] ?? 0), 0);
  });

export const inboxesForFilter = <T extends { id: number }>(inboxes: T[], inboxId: number | null) =>
  inboxId == null ? inboxes : inboxes.filter(inbox => inbox.id === inboxId);

export const chartStageFilter = (
  inboxes: { id: number; stages: { id: number }[] }[],
  inboxId: number | null,
  selectedStageIds: string[],
) => {
  if (inboxId == null) return { stageIds: selectedStageIds, scoped: false };
  const stageIds =
    inboxes.find(inbox => inbox.id === inboxId)?.stages.map(stage => String(stage.id)) ?? [];
  return {
    stageIds: selectedStageIds.length
      ? selectedStageIds.filter(stageId => stageIds.includes(stageId))
      : stageIds,
    scoped: true,
  };
};

export const scopedDailyCounts = (days: DailyOpportunity[], stageIds: string[], scoped: boolean) =>
  scoped && stageIds.length === 0 ? days.map(() => 0) : dailyCounts(days, stageIds);

export const cumulativeCounts = (counts: number[]) => {
  let total = 0;
  return counts.map(count => {
    total += count;
    return total;
  });
};

export type ChartPoint = { x: number; y: number };

export const chartPoints = (values: number[], width: number, height: number): ChartPoint[] => {
  if (width <= CHART_PADDING * 2 || height <= CHART_PADDING * 2 || values.length === 0) return [];
  const max = Math.max(...values, 1);
  const step = values.length > 1 ? (width - CHART_PADDING * 2) / (values.length - 1) : 0;
  return values.map((value, index) => ({
    x: CHART_PADDING + index * step,
    y: height - CHART_PADDING - (value / max) * (height - CHART_PADDING * 2),
  }));
};

export const chartPolyline = (values: number[], width: number, height: number) =>
  chartPoints(values, width, height)
    .map(point => `${point.x},${point.y}`)
    .join(' ');

export const nearestPointIndex = (points: ChartPoint[], x: number) => {
  if (!points.length) return -1;
  return points.reduce(
    (best, point, index) => (Math.abs(point.x - x) < Math.abs(points[best].x - x) ? index : best),
    0,
  );
};

export const chartDayLabel = (date: string, locale: string) => {
  const parsed = new Date(`${date.slice(0, ISO_DATE_LENGTH)}T00:00:00Z`);
  if (!date || Number.isNaN(parsed.getTime())) return '';
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  }).format(parsed);
};

export const chartArea = (points: string, height: number) => {
  const pairs = points.split(' ').filter(Boolean);
  if (pairs.length < 2) return '';
  const firstX = pairs[0].split(',')[0];
  const lastX = pairs[pairs.length - 1].split(',')[0];
  const bottom = height - CHART_PADDING;
  return `M${firstX},${bottom} L${pairs.join(' L')} L${lastX},${bottom} Z`;
};

const isoDay = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * MS_PER_MINUTE);
  return local.toISOString().slice(0, ISO_DATE_LENGTH);
};

export const dashboardQuery = (
  period: DashboardPeriod,
  now: Date,
  custom?: DashboardRange | null,
) => {
  const timezoneOffset = now.getTimezoneOffset() / MINUTES_PER_OFFSET_HOUR;
  if (period === 'custom' && custom?.from && custom?.to) {
    return { from: custom.from, to: custom.to, timezone_offset: timezoneOffset };
  }
  const from =
    period === 'month' || period === 'custom'
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : new Date(now.getTime() - (PERIOD_DAYS[period] - 1) * DAY_MS);
  return {
    from: isoDay(from),
    to: isoDay(now),
    timezone_offset: timezoneOffset,
  };
};

const utcDay = (value: string) => {
  const day = value.slice(0, ISO_DATE_LENGTH);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, ISO_DATE_LENGTH) !== day) {
    return null;
  }
  return date;
};

export const isoDayFromDate = (date: Date) => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

export const dateFromIsoDay = (value: string) => {
  const parsed = utcDay(value);
  if (!parsed) return null;
  return new Date(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
};

export const boundedRangeIssue = (
  from: string,
  to: string,
  maxSpanDays: number,
): 'order' | 'span' | null => {
  const start = utcDay(from);
  const end = utcDay(to);
  if (!start || !end) return 'order';
  const span = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  if (span < 0) return 'order';
  if (span > maxSpanDays) return 'span';
  return null;
};

export const customRangeIssue = (from: string, to: string): 'order' | 'span' | null =>
  boundedRangeIssue(from, to, MAX_DASHBOARD_SPAN_DAYS);

export const hasCrmAdminAccess = (role?: string, userType?: string) =>
  userType === 'SuperAdmin' || CRM_ADMIN_ROLES.includes(role ?? '');

export const isGiaColumn = (column: Pick<KanbanColumn, 'settings'>) =>
  column.settings.entryAction?.type === GIA_ENTRY_ACTION && column.settings.entryAction.enabled;

export const leadsValue = (leads: Pick<CrmOpportunity, 'value'>[]) =>
  leads.reduce((total, lead) => total + (lead.value ?? 0), 0);

export const stageMoveOptions = (
  opportunity: Pick<CrmOpportunity, 'status' | 'stage' | 'archivedAt'>,
  board: KanbanBoard,
  isAdmin: boolean,
) =>
  board.columns.map(column => {
    const stage = columnStage(column, board);
    return { column, stage, decision: resolveMove(opportunity, stage, isAdmin) };
  });

export const shiftColumnCounts = (shift: Record<number, number>, fromId: number, toId?: number) => {
  const next = { ...shift, [fromId]: (shift[fromId] ?? 0) - 1 };
  if (toId) next[toId] = (next[toId] ?? 0) + 1;
  return next;
};

export const columnCount = (column: KanbanColumn, shift: Record<number, number>) =>
  Math.max(0, column.leadsCount + (shift[column.id] ?? 0));

export const isOfficialWhatsappInbox = (provider: string) => provider === WHATSAPP_CLOUD_PROVIDER;

const portuguese = (locale: string) => locale.toLowerCase().startsWith('pt');

const dayMonthLabel = (date: Date, locale: string) => {
  if (portuguese(locale)) {
    const day = date.getUTCDate();
    const month = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(date);
    return `${day === 1 ? '1º' : String(day)} de ${month}`;
  }
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
};

export const periodDateLabel = (value: string, locale: string) => {
  const date = utcDay(value);
  if (!date) return '';
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
};

export const periodRangeLabel = (start: string, end: string, locale: string) => {
  const from = utcDay(start);
  const to = utcDay(end);
  if (!from || !to) return '';
  const fromLabel = dayMonthLabel(from, locale);
  const toLabel = dayMonthLabel(to, locale);
  if (from.toISOString() === to.toISOString()) return fromLabel;
  return `${fromLabel} ${portuguese(locale) ? 'até' : '–'} ${toLabel}`;
};

export const columnStage = (
  column: KanbanColumn,
  board: Pick<KanbanBoard, 'id' | 'name'>,
): KanbanStage =>
  stageFromParts(column.id, column.name, column.color, board.id, board.name, column.settings);

export const primaryConversation = (opportunity: CrmOpportunity) =>
  opportunity.conversations.find(conversation => conversation.primary) ??
  opportunity.conversations[0];

export const listedConversations = (opportunity: Pick<CrmOpportunity, 'conversations'>) =>
  opportunity.conversations
    .filter(conversation => conversation.displayId > 0)
    .sort((left, right) => Number(right.primary) - Number(left.primary));

export const kanbanOpenable = (
  inboxId: number,
  inboxes: { id: number; kanbanEnabled?: boolean }[],
) => inboxes.find(inbox => inbox.id === inboxId)?.kanbanEnabled !== false;

export const waitingClock = (opportunity: CrmOpportunity, now: Date): WaitingClock | null => {
  const conversation = primaryConversation(opportunity);
  if (!conversation?.awaitingReplySince || conversation.status === 'resolved') return null;
  const since = new Date(conversation.awaitingReplySince);
  if (Number.isNaN(since.getTime())) return null;
  const minutes = Math.max(0, Math.floor((now.getTime() - since.getTime()) / MS_PER_MINUTE));
  const alert = minutes > WAITING_ALERT_MINUTES;
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const days = Math.floor(hours / HOURS_PER_DAY);
  if (days) return { kind: 'days', days, hours: hours % HOURS_PER_DAY, alert };
  if (hours) return { kind: 'hours', hours, minutes: minutes % MINUTES_PER_HOUR, alert };
  return { kind: 'minutes', minutes, alert };
};

export const formatMoney = (value: number | null, currency: string, locale: string) => {
  if (value === null) return '';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency || DEFAULT_CURRENCY,
    }).format(value);
  } catch {
    return '';
  }
};

export const opportunityDetailLine = (opportunity: CrmOpportunity) =>
  [opportunity.product || opportunity.companyName, opportunity.service].filter(Boolean).join(' · ');

export const resolveMove = (
  opportunity: Pick<CrmOpportunity, 'status' | 'stage' | 'archivedAt'>,
  target: KanbanStage,
  isAdmin: boolean,
): { kind: MoveKind; reason?: MoveBlock } => {
  if (opportunity.archivedAt) return { kind: 'blocked', reason: 'archived' };
  if (isSaleLocked({ status: opportunity.status, stage: opportunity.stage }, isAdmin)) {
    return { kind: 'blocked', reason: 'sale_locked' };
  }
  if (isGiaStageLocked(target, isAdmin)) return { kind: 'blocked', reason: 'gia_locked' };
  if (target.id === opportunity.stage.id) return { kind: 'same' };
  if (isSaleStage(target)) return { kind: 'sale' };
  if (isLostStage(target)) return { kind: 'lost' };
  return { kind: 'direct' };
};

const cpfCheckDigit = (digits: number[], weight: number) => {
  const remainder =
    digits.reduce((total, digit, index) => total + digit * (weight - index), 0) % CPF_LENGTH;
  return remainder < 2 ? 0 : CPF_LENGTH - remainder;
};

export const isValidCpf = (value: string) => {
  const cpf = value.replace(/\D/g, '');
  if (cpf.length !== CPF_LENGTH || new Set(cpf).size === 1) return false;
  const digits = [...cpf].map(digit => Number(digit));
  return (
    cpfCheckDigit(digits.slice(0, 9), CPF_WEIGHT_FIRST) === digits[9] &&
    cpfCheckDigit(digits.slice(0, CPF_WEIGHT_FIRST), CPF_WEIGHT_SECOND) === digits[CPF_LENGTH - 1]
  );
};

export const saleDraftIssue = (
  stage: KanbanStage,
  draft: Partial<Record<string, string>>,
  required: string[],
): 'missing' | 'cpf' | null => {
  if (required.some(field => !draft[field]?.trim())) return 'missing';
  if (
    stageCategory(stage) === 'sales_BR' &&
    required.includes('document') &&
    !isValidCpf(draft.document ?? '')
  ) {
    return 'cpf';
  }
  return null;
};

export const lostDraftIssue = (reason: string, notes: string): 'notes' | 'length' | null => {
  if (reason === 'other' && !notes.trim()) return 'notes';
  if (notes.trim().length > LOST_NOTES_LIMIT) return 'length';
  return null;
};

const phoneDigits = (phone: string) => phone.replace(/\D/g, '');

export const parseOpportunityValue = (value: string) => {
  const raw = value.replace(/[^\d,.-]/g, '').trim();
  if (!raw) return undefined;
  const normalized = raw.includes(',') ? raw.replace(/\./g, '').replace(',', '.') : raw;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
};

export const maskBrlInput = (value: string) => {
  const digits = value.replace(/\D/g, '').replace(/^0+/, '');
  if (!digits) return '';
  const padded = digits.padStart(3, '0');
  const cents = padded.slice(-2);
  const whole = padded.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${whole},${cents}`;
};

export const formatBrl = (value: number) => maskBrlInput(String(Math.round(Math.abs(value) * 100)));

export const commercialAmount = (value: string): number | null | undefined => {
  const raw = value.trim();
  if (!raw) return null;
  const parsed = parseOpportunityValue(raw);
  return parsed === undefined ? undefined : parsed;
};

export const createOpportunityIssue = (
  input: CreateOpportunityInput,
): 'name' | 'phone' | 'email' | 'value' | null => {
  if (!input.name.trim()) return 'name';
  const digits = phoneDigits(input.phone);
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) return 'phone';
  if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) return 'email';
  if (input.value.trim() && parseOpportunityValue(input.value) === undefined) return 'value';
  return null;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const newContactIssue = (input: {
  name: string;
  phone: string;
  email: string;
}): 'name' | 'phone' | 'phone_invalid' | 'email' | null => {
  if (!input.name.trim()) return 'name';
  const digits = phoneDigits(input.phone);
  if (!digits) return 'phone';
  if (digits.length < PHONE_MIN_DIGITS || digits.length > PHONE_MAX_DIGITS) return 'phone_invalid';
  if (input.email.trim() && !EMAIL_PATTERN.test(input.email.trim())) return 'email';
  return null;
};

/** National numbers get Brazil's code, matching the +55 shown beside the field. */
export const contactPhoneForApi = (phone: string) => {
  const digits = phoneDigits(phone);
  if (!digits) return '';
  if (digits.length > 11) return `+${digits}`;
  return `+55${digits}`;
};

export const contactPhoneInput = (value: string) => {
  const digits = phoneDigits(value);
  if (!(digits.startsWith('55') && digits.length > 11)) return value;
  return value.replace(/^\s*\+?\s*55[\s-]*/, '').trimStart();
};

export const emptyAdvancedFilters = (): KanbanAdvancedFilters => ({
  labels: [],
  teamId: '',
  linkedInboxId: '',
  conversationAssigneeId: '',
  conversationTeamId: '',
  conversationStatus: '',
  lastReplyBot: false,
  waitingMinutes: '',
});

export const advancedFilterCount = (filters: KanbanAdvancedFilters) =>
  [
    filters.labels.length > 0,
    filters.teamId,
    filters.linkedInboxId,
    filters.conversationAssigneeId,
    filters.conversationTeamId,
    filters.conversationStatus,
    filters.lastReplyBot,
    filters.waitingMinutes.trim(),
  ].filter(Boolean).length;

export const leadQuery = ({
  boardId,
  columnId,
  page,
  search,
  sort,
  range,
  archived,
  perPage,
  filters,
}: {
  boardId: number;
  columnId?: number;
  page: number;
  search: string;
  sort: LeadSort;
  range: LeadRange;
  archived?: boolean;
  perPage?: number;
  filters?: KanbanAdvancedFilters;
}) => {
  const query: Record<string, string | number | string[]> = {
    board_id: boardId,
    page,
    per_page: perPage ?? PAGE_SIZE,
  };
  if (columnId) query.column_id = columnId;
  const term = search.trim().slice(0, SEARCH_LIMIT);
  if (term) query.q = term;
  const sorting = SORT_QUERY[sort];
  if (sorting.sortBy && sorting.sortDirection) {
    query.sort_by = sorting.sortBy;
    query.sort_direction = sorting.sortDirection;
  }
  if (range !== 'all') query.date_range = range;
  if (archived) query.archived = 'true';
  if (filters?.labels.length) query.conversation_labels = filters.labels;
  if (filters?.teamId) query.team_id = filters.teamId;
  if (filters?.linkedInboxId) query.inbox_id = filters.linkedInboxId;
  if (filters?.conversationAssigneeId)
    query.conversation_assignee_id = filters.conversationAssigneeId;
  if (filters?.conversationTeamId) query.conversation_team_id = filters.conversationTeamId;
  if (filters?.conversationStatus) query.conversation_status = filters.conversationStatus;
  if (filters?.lastReplyBot) query.last_reply_bot = 'true';
  const waiting = filters?.waitingMinutes.trim();
  if (waiting) query.waiting_minutes = waiting;
  return query;
};

export const adjacentColumn = (columns: KanbanColumn[], columnId: number, direction: -1 | 1) => {
  const index = columns.findIndex(column => column.id === columnId);
  if (index < 0) return null;
  return columns[index + direction] ?? null;
};

export const scheduleWindow = (now: Date) => ({
  start_at: new Date(now.getTime() - SCHEDULE_LOOKBACK_DAYS * DAY_MS).toISOString(),
  end_at: new Date(now.getTime() + SCHEDULE_LOOKAHEAD_DAYS * DAY_MS).toISOString(),
});

export const QUEUE_PREVIEW_LIMIT = 3;

export const scheduleQueueQuery = (now: Date) => ({
  ...scheduleWindow(now),
  per_page: '1',
});

export const scheduleQueuePreviewQuery = (now: Date) => ({
  ...scheduleWindow(now),
  status: 'pending',
  per_page: String(QUEUE_PREVIEW_LIMIT),
});

export type FollowUpRow = {
  action: ScheduledActionItem;
  overdue: boolean;
};

const scheduledAtMs = (value: string) => {
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : Number.NaN;
};

export const followUpRows = (
  actions: ScheduledActionItem[],
  now: Date,
  limit = QUEUE_PREVIEW_LIMIT,
): FollowUpRow[] =>
  actions
    .filter(action => action.status === 'pending' && action.opportunityId > 0)
    .slice(0, limit)
    .map(action => {
      const at = scheduledAtMs(action.scheduledAt);
      return { action, overdue: Number.isFinite(at) && at < now.getTime() };
    });

export const activeBoard = (boards: KanbanBoard[]) =>
  boards.find(board => board.active && board.columns.length > 0) ??
  boards.find(board => board.active) ??
  boards[0] ??
  null;

export const moveLeadLocally = (
  pages: Record<number, CrmOpportunity[]>,
  lead: CrmOpportunity,
  target: KanbanStage,
) => {
  const next: Record<number, CrmOpportunity[]> = {};
  Object.entries(pages).forEach(([columnId, leads]) => {
    next[Number(columnId)] = leads.filter(item => item.id !== lead.id);
  });
  const moved = { ...lead, stage: target, position: Number.MAX_SAFE_INTEGER };
  next[target.id] = [...(next[target.id] ?? []), moved];
  return next;
};

export { PAGE_SIZE };
