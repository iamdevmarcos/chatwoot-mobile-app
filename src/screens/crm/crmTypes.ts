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
