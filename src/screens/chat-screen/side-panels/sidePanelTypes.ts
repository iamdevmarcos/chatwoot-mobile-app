export type SidePanelId = 'contact' | 'salesMethod' | 'commercial' | 'scripts';

export type ChecklistStep = {
  id: string;
  title?: string;
  text?: string;
  guidance?: string;
  description?: string;
  completed?: boolean;
  actions?: unknown[];
  checklist?: ChecklistStep[];
};

export type SalesMethodOption = {
  id: number;
  name: string;
  description?: string;
};

export type SalesMethodRunSummary = {
  id: number;
  methodName: string;
  status: string;
  startedAt?: string;
  endedAt?: string;
};

export type SalesMethodChecklist = {
  available: boolean;
  availableMethods: SalesMethodOption[];
  id?: number;
  methodName?: string;
  salesMethodId?: number;
  status?: string;
  checklist: ChecklistStep[];
  aiMessage?: string;
  needsRefresh?: boolean;
  aiActions?: {
    fillWithAiConfigured?: boolean;
    evaluateWithAiConfigured?: boolean;
  };
  history: SalesMethodRunSummary[];
};

export type StageSettings = {
  stageCategory?: string;
  entryAction?: { type?: string; enabled?: boolean };
  saleRequiredFields?: Record<string, boolean>;
};

export type KanbanStage = {
  id: number;
  name: string;
  color?: string;
  settings?: StageSettings;
  boardId: number;
  boardName: string;
};

export type ScheduledAction = {
  id: number;
  conversationId?: number;
  scheduledAt: string;
  privateNote?: string;
  customerMessage?: string;
  status: string;
  failureReason?: string;
  reopenConversation?: boolean;
};

export type OpportunityLabel = {
  id: number | string;
  title: string;
};

export type OpportunityConversation = {
  id: number;
  primary?: boolean;
  assignee?: { id: number; name?: string | null } | null;
};

export type Opportunity = {
  id: number;
  title?: string | null;
  status?: string;
  name?: string | null;
  createdAt?: string;
  labels?: OpportunityLabel[];
  stage: KanbanStage;
  conversations?: OpportunityConversation[];
  scheduledActions?: ScheduledAction[];
};

export type CommercialSidebar = {
  isWhatsappCloud: boolean;
  inboxId: number | null;
  whatsappWindowExpiresAt: string | null;
  opportunities: Opportunity[];
  stages: KanbanStage[];
};

export type ScriptPhase = {
  id: number;
  name: string;
  color?: string | null;
  scriptsCount: number;
};

export type SalesScript = {
  id: number;
  title?: string | null;
  script: string;
};

export type ContactNote = {
  id: number;
  content: string;
  createdAt: number;
  user?: { name?: string | null };
};

export type ContactRecord = {
  id: number;
  name?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  identifier?: string | null;
  thumbnail?: string | null;
  createdAt?: number;
  customAttributes: Record<string, string>;
  additionalAttributes: {
    description?: string;
    companyName?: string;
    city?: string;
    country?: string;
    countryCode?: string;
    location?: string;
  };
  activeSalesOpportunitiesCount?: number;
  archivedSalesOpportunitiesCount?: number;
};

export type SaleFieldKey =
  | 'full_name'
  | 'document'
  | 'mobile_phone'
  | 'invoice_number'
  | 'value'
  | 'product';

export type LossReason =
  | 'price'
  | 'no_response'
  | 'credit_denied'
  | 'competitor'
  | 'unavailable'
  | 'gave_up'
  | 'invalid_contact'
  | 'duplicate'
  | 'other';
