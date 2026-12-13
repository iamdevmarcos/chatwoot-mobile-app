import type { Inbox } from '@/types/Inbox';
import type { TemplateSendParams, WhatsAppMessageTemplate } from '@/types/MessageTemplate';
import { isGiaStageLocked } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { getTemplates } from '@/utils/messageTemplateUtils';

export const SEARCH_DEBOUNCE_MS = 300;
export const MIN_QUERY_LENGTH = 2;
export const MIN_PHONE_DIGITS = 8;
export const TEAM_CONFLICT_ERROR =
  'A conversation already exists for this contact and belongs to another team';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AVISA_PROVIDER = 'avisa';

const CHANNEL_PRIORITY: Record<string, number> = {
  'Channel::Email': 1,
  'Channel::Whatsapp': 2,
  'Channel::Sms': 3,
  'Channel::TwilioSms': 4,
  'Channel::WebWidget': 5,
  'Channel::Api': 6,
};
const UNKNOWN_CHANNEL_PRIORITY = 999;

export type ComposeContact = {
  id: number;
  name: string;
  email: string | null;
  phoneNumber: string | null;
  thumbnail: string | null;
};

export type ContactableInboxRow = {
  sourceId?: string;
  whatsappBlocked?: boolean;
  inbox?: {
    id?: number;
    name?: string;
    channelType?: string;
    provider?: string;
  };
};

export type ContactableInbox = {
  id: number;
  name: string;
  sourceId: string;
  channelType: string;
  provider?: string;
  phoneNumber?: string;
  email?: string;
  medium?: string;
  lockToSingleConversation: boolean;
  whatsappBlocked: boolean;
  messageTemplates?: WhatsAppMessageTemplate[];
  hiddenMessageTemplateIds: string[];
};

export type OpportunityStage = {
  id: number;
  name: string;
  settings?: {
    entryAction?: { type?: string; enabled?: boolean };
  };
};

export type OpportunityConfiguration = {
  boardName: string;
  defaultStageId: number | null;
  stages: OpportunityStage[];
};

export type ComposeTemplate = {
  message: string;
  templateParams: TemplateSendParams;
};

export type ComposeBlock =
  | 'contact'
  | 'inbox'
  | 'blocked'
  | 'existing'
  | 'subject'
  | 'message'
  | 'template'
  | 'stage'
  | null;

export type ComposeAction = 'send' | 'template' | 'open' | 'blocked';

export type ContactCreatePayload = {
  name: string;
  email?: string;
  phone_number?: string;
};

export type ConversationCreateBody = {
  inbox_id: number;
  contact_id: number;
  source_id: string;
  assignee_id: number;
  message: {
    content: string;
    template_params?: TemplateSendParams;
  };
  additional_attributes?: { mail_subject: string };
  create_sales_opportunity?: boolean;
  sales_opportunity_column_id?: number;
};

type ComposeInput = {
  contactId: number | null;
  inbox: ContactableInbox | null;
  assigneeId: number | null;
  message: string;
  subject: string;
  template: ComposeTemplate | null;
  existing: boolean;
  opportunity: OpportunityConfiguration | null;
  createOpportunity: boolean;
  stageId: number | null;
};

export function toComposeContact(contact: {
  id: number;
  name?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  thumbnail?: string | null;
}): ComposeContact {
  return {
    id: contact.id,
    name: typeof contact.name === 'string' ? contact.name.trim() : '',
    email: typeof contact.email === 'string' ? contact.email.trim() || null : null,
    phoneNumber:
      typeof contact.phoneNumber === 'string' ? contact.phoneNumber.trim() || null : null,
    thumbnail: typeof contact.thumbnail === 'string' ? contact.thumbnail.trim() || null : null,
  };
}

export function contactPhotoUri(thumbnail: unknown, installationUrl?: unknown): string | null {
  if (typeof thumbnail !== 'string') return null;
  const value = thumbnail.trim();
  if (!value) return null;
  if (value.startsWith('https://') || value.startsWith('http://')) return value;
  if (typeof installationUrl !== 'string') return null;
  const base = installationUrl.trim().replace(/\/$/, '');
  if (value.startsWith('/') && base) return `${base}${value}`;
  return null;
}

export type ConflictAssignment = {
  assigneeName: string | null;
  teamName: string | null;
};

function textValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function recordValue(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null;
  return value as Record<string, unknown>;
}

export function conflictAssignment(data: unknown): ConflictAssignment {
  const body = recordValue(data);
  if (!body) return { assigneeName: null, teamName: null };
  const conversation = recordValue(body.conversation);
  const meta = recordValue(body.meta) ?? recordValue(conversation?.meta);
  const assignee = recordValue(meta?.assignee) ?? recordValue(body.assignee);
  const team = recordValue(meta?.team) ?? recordValue(body.team);
  return {
    assigneeName:
      textValue(body.assignee_name) ?? textValue(body.assigneeName) ?? textValue(assignee?.name),
    teamName: textValue(body.team_name) ?? textValue(body.teamName) ?? textValue(team?.name),
  };
}

export function reachableContacts(contacts: ComposeContact[]): ComposeContact[] {
  return contacts.filter(contact => Boolean(contact.phoneNumber || contact.email));
}

export function contactInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[1]?.[0] ?? '') : (parts[0]?.[1] ?? '');
  return `${first}${second}`.toUpperCase();
}

export function sanitizePhone(input: string): string {
  return `+${input.replace(/\D/g, '')}`;
}

export function contactCreatePayload(query: string): ContactCreatePayload | null {
  const trimmed = query.trim();
  if (trimmed.includes('@')) {
    if (!EMAIL_PATTERN.test(trimmed)) return null;
    const local = trimmed.split('@')[0] ?? trimmed;
    return {
      name: local.charAt(0).toUpperCase() + local.slice(1),
      email: trimmed,
    };
  }
  if (!trimmed.startsWith('+')) return null;
  const phone = sanitizePhone(trimmed);
  const digits = phone.slice(1);
  if (digits.length < MIN_PHONE_DIGITS) return null;
  return { name: digits, phone_number: phone };
}

export function shouldOfferNewContact(query: string, contacts: ComposeContact[]): boolean {
  const payload = contactCreatePayload(query);
  if (!payload) return false;
  const email = payload.email?.toLowerCase();
  return !contacts.some(contact => {
    if (email && contact.email?.toLowerCase() === email) return true;
    return Boolean(payload.phone_number && contact.phoneNumber === payload.phone_number);
  });
}

function channelRank(channelType: string): number {
  return CHANNEL_PRIORITY[channelType] ?? UNKNOWN_CHANNEL_PRIORITY;
}

export function mergeContactableInboxes(
  rows: ContactableInboxRow[],
  known: Inbox[],
): ContactableInbox[] {
  const merged = rows.flatMap(row => {
    const sourceId = typeof row.sourceId === 'string' ? row.sourceId.trim() : '';
    const inboxId = row.inbox?.id;
    if (!sourceId || inboxId == null) return [];
    const match = known.find(inbox => Number(inbox.id) === Number(inboxId));
    const inbox: ContactableInbox = {
      id: Number(inboxId),
      name: match?.name || row.inbox?.name || '',
      sourceId,
      channelType: match?.channelType || row.inbox?.channelType || '',
      provider: match?.provider || row.inbox?.provider,
      phoneNumber: match?.phoneNumber || undefined,
      email: match?.email || undefined,
      medium: match?.medium || undefined,
      lockToSingleConversation: match?.lockToSingleConversation !== false,
      whatsappBlocked: row.whatsappBlocked === true,
      messageTemplates: Array.isArray(match?.messageTemplates) ? match.messageTemplates : undefined,
      hiddenMessageTemplateIds: Array.isArray(match?.hiddenMessageTemplateIds)
        ? match.hiddenMessageTemplateIds.map(String)
        : [],
    };
    return [inbox];
  });

  return merged.sort((left, right) => {
    const rank = channelRank(left.channelType) - channelRank(right.channelType);
    if (rank !== 0) return rank;
    return left.name.localeCompare(right.name);
  });
}

export function isOfficialWhatsapp(inbox: ContactableInbox): boolean {
  return inbox.channelType === 'Channel::Whatsapp' && inbox.provider !== AVISA_PROVIDER;
}

export function isEmailInbox(inbox: ContactableInbox): boolean {
  return inbox.channelType === 'Channel::Email';
}

export function inboxLabel(
  inbox: Pick<ContactableInbox, 'name' | 'channelType' | 'email' | 'phoneNumber'>,
): string {
  if (inbox.channelType === 'Channel::Email' && inbox.email) {
    return `${inbox.name} (${inbox.email})`;
  }
  if (
    (inbox.channelType === 'Channel::Whatsapp' || inbox.channelType === 'Channel::TwilioSms') &&
    inbox.phoneNumber
  ) {
    return `${inbox.name} (${inbox.phoneNumber})`;
  }
  return inbox.name;
}

export function channelCaptionKey(
  channelType: string,
): 'whatsapp' | 'email' | 'sms' | 'web' | 'api' | 'other' {
  if (channelType === 'Channel::Whatsapp') return 'whatsapp';
  if (channelType === 'Channel::Email') return 'email';
  if (channelType === 'Channel::Sms' || channelType === 'Channel::TwilioSms') return 'sms';
  if (channelType === 'Channel::WebWidget') return 'web';
  if (channelType === 'Channel::Api') return 'api';
  return 'other';
}

export function templatesForNewConversation(inbox: ContactableInbox) {
  const hiddenIds = Array.isArray(inbox.hiddenMessageTemplateIds)
    ? inbox.hiddenMessageTemplateIds
    : [];
  const hidden = new Set(hiddenIds.map(String));
  const templates = (Array.isArray(inbox.messageTemplates) ? inbox.messageTemplates : []).filter(
    template => template.id == null || !hidden.has(String(template.id)),
  );
  return getTemplates(templates, undefined);
}

export function pickStageId(
  stages: OpportunityStage[],
  isAdmin: boolean,
  preferred: number | null,
): number | null {
  const open = stages.filter(stage => !isGiaStageLocked({ settings: stage.settings }, isAdmin));
  if (open.length === 0) return null;
  if (preferred != null && open.some(stage => stage.id === preferred)) return preferred;
  return open[0]?.id ?? null;
}

export function stageLocked(stage: OpportunityStage, isAdmin: boolean): boolean {
  return isGiaStageLocked({ settings: stage.settings }, isAdmin);
}

export function composeBlock(input: ComposeInput): ComposeBlock {
  if (input.contactId == null) return 'contact';
  if (!input.inbox || input.assigneeId == null) return 'inbox';
  if (input.inbox.whatsappBlocked) return 'blocked';
  if (input.existing) return 'existing';
  if (input.opportunity && input.createOpportunity && input.stageId == null) return 'stage';
  if (isEmailInbox(input.inbox) && !input.subject.trim()) return 'subject';
  if (isOfficialWhatsapp(input.inbox)) {
    return input.template ? null : 'template';
  }
  return input.message.trim() ? null : 'message';
}

export function isTeamConflict(message: string): boolean {
  return message === TEAM_CONFLICT_ERROR;
}

export function showRestrictedCopy(
  noAccess: boolean,
  assigneeId: number | null,
  userId: number | null,
): boolean {
  if (noAccess) return true;
  return assigneeId != null && assigneeId !== userId;
}

export type AssignmentCopy =
  | { key: 'assigned_team'; assigneeName: string; teamName: string }
  | { key: 'assigned'; assigneeName: string }
  | { key: 'team'; teamName: string }
  | { key: 'unassigned' };

export function assignmentCopy(
  assigneeName?: string | null,
  teamName?: string | null,
  known = false,
): AssignmentCopy | null {
  const assignee = typeof assigneeName === 'string' ? assigneeName.trim() : '';
  const team = typeof teamName === 'string' ? teamName.trim() : '';
  if (assignee && team) return { key: 'assigned_team', assigneeName: assignee, teamName: team };
  if (assignee) return { key: 'assigned', assigneeName: assignee };
  if (team) return { key: 'team', teamName: team };
  if (known) return { key: 'unassigned' };
  return null;
}

export function composeAction(block: ComposeBlock): ComposeAction {
  if (block === 'existing') return 'open';
  if (block === 'template') return 'template';
  if (block === null) return 'send';
  return 'blocked';
}

export function buildConversationBody(input: {
  contactId: number;
  inbox: ContactableInbox;
  assigneeId: number;
  message: string;
  subject: string;
  template: ComposeTemplate | null;
  opportunity: OpportunityConfiguration | null;
  createOpportunity: boolean;
  stageId: number | null;
}): ConversationCreateBody {
  const official = isOfficialWhatsapp(input.inbox);
  const body: ConversationCreateBody = {
    inbox_id: input.inbox.id,
    contact_id: input.contactId,
    source_id: input.inbox.sourceId,
    assignee_id: input.assigneeId,
    message: official
      ? { content: input.template?.message ?? '', template_params: input.template?.templateParams }
      : { content: input.message.trim() },
  };
  if (isEmailInbox(input.inbox)) {
    body.additional_attributes = { mail_subject: input.subject.trim() };
  }
  if (input.opportunity) {
    body.create_sales_opportunity = input.createOpportunity;
    if (input.createOpportunity && input.stageId != null) {
      body.sales_opportunity_column_id = input.stageId;
    }
  }
  return body;
}
