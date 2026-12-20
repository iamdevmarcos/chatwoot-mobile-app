import type { KanbanStage, StageSettings } from '@/screens/chat-screen/side-panels/sidePanelTypes';

export type DashboardStage = {
  id: number;
  name: string;
  color: string;
  count: number;
};

export type DashboardBoard = {
  id: number;
  name: string;
};

export type DashboardInbox = {
  id: number;
  name: string;
  provider: string;
  total: number;
  kanbanEnabled: boolean;
  boards: DashboardBoard[];
  stages: DashboardStage[];
};

export type DashboardPeriod = 'month' | 'last_7' | 'last_30' | 'last_90' | 'custom';

export type DashboardPreset = Exclude<DashboardPeriod, 'custom'>;

export type DashboardRange = {
  from: string;
  to: string;
};

export type DailyOpportunity = {
  date: string;
  count: number;
  stageCounts: Record<string, number>;
};

export type CrmDashboard = {
  period: { start: string; end: string };
  inboxes: DashboardInbox[];
  newOpportunities: DailyOpportunity[];
};

export type KanbanColumn = {
  id: number;
  name: string;
  color: string;
  position: number;
  settings: StageSettings;
  sourceSettings: Record<string, unknown>;
  leadsCount: number;
};

export type KanbanBoard = {
  id: number;
  name: string;
  active: boolean;
  inboxId: number;
  restrictProducts?: boolean;
  columns: KanbanColumn[];
};

export type OpportunityLabel = {
  id: number | string;
  title: string;
  color: string | null;
};

export type OpportunityConversation = {
  id: number;
  displayId: number;
  status: string;
  primary: boolean;
  inboxId: number;
  inboxName: string;
  awaitingReplySince: string | null;
  assigneeName: string;
  teamName: string;
  botName: string;
  whatsappCloud: boolean;
  windowExpiresAt: string | null;
};

export type OpportunityEvent = {
  id: number;
  eventType: string;
  content: string;
  createdAt: string;
  userName: string;
};

export type CrmOpportunity = {
  id: number;
  inboxId: number;
  name: string;
  title: string;
  status: string;
  value: number | null;
  currency: string;
  product: string;
  service: string;
  companyName: string;
  createdAt: string | null;
  archivedAt: string | null;
  nextScheduledActionAt: string | null;
  labels: OpportunityLabel[];
  stage: KanbanStage;
  position: number;
  phone: string;
  email: string;
  assigneeName: string;
  contactDeleted: boolean;
  reimported: boolean;
  conversations: OpportunityConversation[];
  events: OpportunityEvent[];
};

export type OpportunityPage = {
  opportunities: CrmOpportunity[];
  page: number;
  totalPages: number;
  count: number;
};

export type ScheduledActionItem = {
  id: number;
  opportunityId: number;
  status: string;
  scheduledAt: string;
  privateNote: string;
  customerMessage: string;
  failureReason: string;
  contactName: string;
  title: string;
  stageName: string;
  inboxName: string;
};

export type ScheduledActionsPage = {
  actions: ScheduledActionItem[];
  summary: { total: number; pending: number; overdue: number; failed: number };
};

export type ScheduleKindFilter = 'all' | 'messages' | 'appointments';

export type ScheduleViewMode = 'list' | 'calendar';

export type SchedulePeriodId =
  | 'tomorrow'
  | 'friday'
  | 'this_week'
  | 'this_month'
  | 'month'
  | 'overdue'
  | 'custom';

export type ScheduleStatusTab = 'all' | 'pending' | 'overdue' | 'failed';

export type ScheduleSummary = { total: number; pending: number; overdue: number; failed: number };

export type ScheduleOpportunity = {
  id: number;
  title: string;
  contactName: string;
  createdAt: string;
  inboxId: number;
  inboxName: string;
  boardId: number;
  boardName: string;
  stageId: number;
  stageName: string;
  assigneeId: number;
  assigneeName: string;
  labels: OpportunityLabel[];
};

export type ScheduleMessage = {
  kind: 'message';
  id: number;
  opportunityId: number;
  status: string;
  scheduledAt: string;
  privateNote: string;
  customerMessage: string;
  failureReason: string;
  reopenConversation: boolean;
  templateParams: Record<string, unknown>;
  executedAt: string;
  cancelledAt: string;
  createdByName: string;
  conversationDisplayId: number;
  appointmentId: number;
  appointmentName: string;
  minutesBefore: number;
  whatsappCloud: boolean;
  windowExpiresAt: string | null;
  inboxId: number;
  opportunity: ScheduleOpportunity;
};

export type ScheduleAppointment = {
  kind: 'appointment';
  id: number;
  opportunityId: number;
  status: string;
  scheduledAt: string;
  startsAt: string;
  endsAt: string;
  name: string;
  description: string;
  cancelledAt: string;
  createdByName: string;
  reminders: ScheduleMessage[];
  opportunity: ScheduleOpportunity;
};

export type ScheduleRecord = ScheduleMessage | ScheduleAppointment;

export type ScheduleFilterOption = { id: number; name: string };

export type SchedulingInbox = {
  id: number;
  name: string;
  kanbanEnabled: boolean;
  hasBoard: boolean;
};

export type ScheduleFilters = {
  inboxes: ScheduleFilterOption[];
  assignees: ScheduleFilterOption[];
  schedulingInboxes: SchedulingInbox[];
};

export type SchedulesPage = {
  records: ScheduleRecord[];
  summary: ScheduleSummary;
  nextPage: number | null;
  filters: ScheduleFilters | null;
};

export type ScheduleQuery = {
  kind: ScheduleKindFilter;
  period: SchedulePeriodId;
  month: string;
  startDate: string;
  endDate: string;
  inboxId: string;
  assigneeId: string;
  status: string;
  search: string;
  tab: ScheduleStatusTab;
};

export type AppointmentReminderDraft = {
  key: string;
  id: number;
  status: string;
  minutesBefore: number;
  privateNote: string;
  customerMessage: string;
  templateParams: Record<string, unknown>;
  reopenConversation: boolean;
  conversationDisplayId: number;
  scheduledAt: string;
};

export type AppointmentPayload = {
  name: string;
  description: string;
  startsAt: string;
  endsAt: string;
  reminders: {
    id?: number;
    conversationId?: number;
    minutesBefore: number;
    privateNote: string;
    customerMessage: string;
    templateParams: Record<string, unknown>;
    reopenConversation: boolean;
  }[];
};

export type OpportunityChoice = { id: number; title: string; stage: string };

export type LeadSort = 'awaiting_reply' | 'newest' | 'oldest' | 'value';

export type LeadRange = 'all' | 'today' | 'week' | 'month';

export type KanbanAdvancedFilters = {
  labels: string[];
  teamId: string;
  linkedInboxId: string;
  conversationAssigneeId: string;
  conversationTeamId: string;
  conversationStatus: string;
  lastReplyBot: boolean;
  waitingMinutes: string;
};

export type CreateOpportunityInput = {
  name: string;
  phone: string;
  email: string;
  title: string;
  value: string;
};

export type MoveKind = 'same' | 'blocked' | 'direct' | 'sale' | 'lost';

export type MoveBlock = 'archived' | 'sale_locked' | 'gia_locked';

export type WaitingClock =
  | { kind: 'minutes'; minutes: number; alert: boolean }
  | { kind: 'hours'; hours: number; minutes: number; alert: boolean }
  | { kind: 'days'; days: number; hours: number; alert: boolean };
