import { connectivityMessage, isConnectivityError } from '@/utils/requestError';

import type {
  ChecklistStep,
  CommercialSidebar,
  ContactRecord,
  KanbanStage,
  LossReason,
  Opportunity,
  SaleFieldKey,
  SalesMethodChecklist,
  ScheduledAction,
} from './sidePanelTypes';

const UNIX_MILLIS_THRESHOLD = 1_000_000_000_000;
const REGIONAL_INDICATOR_BASE = 127397;
const COUNTRY_CODE_LENGTH = 2;

export const LEGACY_PHASE_COLORS: Record<string, string> = {
  blue: '#1F93FF',
  teal: '#12A594',
  green: '#30A46C',
  amber: '#F5A623',
  ruby: '#E5484D',
  violet: '#8E4EC6',
};

export const DEFAULT_PHASE_COLOR = '#1F93FF';

export const SALE_STAGE_CATEGORIES = ['sales', 'sales_BR', 'sales_custom'] as const;
export const LOST_STAGE_CATEGORY = 'sales_lost';

export const DEFAULT_SALE_FIELDS: SaleFieldKey[] = [
  'full_name',
  'document',
  'mobile_phone',
  'invoice_number',
  'value',
];

export const LOSS_REASONS: LossReason[] = [
  'price',
  'no_response',
  'credit_denied',
  'competitor',
  'unavailable',
  'gave_up',
  'invalid_contact',
  'duplicate',
  'other',
];

export const HIDDEN_SCRIPT_VARIABLES = new Set([
  'contact.id',
  'inbox.id',
  'contact.last_name',
  'agent.last_name',
  'agent.email',
]);

const SCRIPT_PLACEHOLDER_PATTERN = /\[((?:(?!\[|]|\r|\n).)+)]/g;
const SALE_FIELD_BY_KEY: Record<string, SaleFieldKey> = {
  fullName: 'full_name',
  full_name: 'full_name',
  document: 'document',
  mobilePhone: 'mobile_phone',
  mobile_phone: 'mobile_phone',
  invoiceNumber: 'invoice_number',
  invoice_number: 'invoice_number',
  value: 'value',
  product: 'product',
};

export const phaseColor = (color?: string | null) => {
  if (!color) return DEFAULT_PHASE_COLOR;
  return LEGACY_PHASE_COLORS[color] || color;
};

const isScriptPlaceholder = (content: string, match: string, index: number) => {
  const previousCharacter = content[index - 1];
  const nextCharacter = content[index + match.length];
  return previousCharacter !== '!' && previousCharacter !== '[' && nextCharacter !== '(';
};

export const scriptPlaceholders = (content: string) => {
  const names = Array.from(content.matchAll(SCRIPT_PLACEHOLDER_PATTERN))
    .filter(match => isScriptPlaceholder(content, match[0], match.index ?? 0))
    .map(match => match[1].trim())
    .filter(Boolean);
  return [...new Set(names)];
};

export const fillScriptPlaceholders = (content: string, values: Record<string, string>) =>
  content.replace(
    SCRIPT_PLACEHOLDER_PATTERN,
    (match, name: string, index: number, source: string) =>
      isScriptPlaceholder(source, match, index) ? values[name.trim()] || '' : match,
  );

export const visibleVariableEntries = (variables: Record<string, string | number | boolean>) =>
  Object.entries(variables).filter(([key]) => !HIDDEN_SCRIPT_VARIABLES.has(key));

export const selectableChecklistItems = (steps: ChecklistStep[]): ChecklistStep[] =>
  steps.flatMap(step => [step, ...(step.checklist ?? [])]);

export const completedChecklistCount = (steps: ChecklistStep[]) =>
  selectableChecklistItems(steps).filter(item => item.completed).length;

export const checklistHasDetails = (step: ChecklistStep) =>
  Boolean(step.guidance || step.description || step.checklist?.length);

export const stageCategory = (stage?: { settings?: KanbanStage['settings'] }) =>
  stage?.settings?.stageCategory || 'default';

export const isSaleStage = (stage?: { settings?: KanbanStage['settings'] }) =>
  SALE_STAGE_CATEGORIES.includes(stageCategory(stage) as (typeof SALE_STAGE_CATEGORIES)[number]);

export const isLostStage = (stage?: { settings?: KanbanStage['settings'] }) =>
  stageCategory(stage) === LOST_STAGE_CATEGORY;

export const isGiaStageLocked = (stage: { settings?: KanbanStage['settings'] }, isAdmin: boolean) =>
  !isAdmin &&
  stage.settings?.entryAction?.type === 'gia_campaign' &&
  stage.settings.entryAction.enabled === true;

export const isSaleLocked = (
  opportunity: Pick<Opportunity, 'status' | 'stage'>,
  isAdmin: boolean,
) => !isAdmin && (opportunity.status === 'won' || isSaleStage(opportunity.stage));

export const stagesForBoard = (stages: KanbanStage[], boardId: number) =>
  stages.filter(stage => stage.boardId === boardId);

export const saleFieldsForStage = (stage: KanbanStage): SaleFieldKey[] => {
  if (stageCategory(stage) !== 'sales_custom') return DEFAULT_SALE_FIELDS;
  const configured = stage.settings?.saleRequiredFields;
  if (!configured) return DEFAULT_SALE_FIELDS;
  const fields = Object.entries(configured)
    .filter(([, required]) => required)
    .map(([key]) => SALE_FIELD_BY_KEY[key])
    .filter((field): field is SaleFieldKey => Boolean(field));
  return fields.length ? fields : DEFAULT_SALE_FIELDS;
};

export const countryFlag = (countryCode?: string | null) => {
  if (!countryCode || countryCode.length !== COUNTRY_CODE_LENGTH) return '';
  const code = countryCode.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(
    ...[...code].map(char => REGIONAL_INDICATOR_BASE + char.charCodeAt(0)),
  );
};

export const toDate = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') return null;
  const millis =
    typeof value === 'number' && value < UNIX_MILLIS_THRESHOLD ? value * 1000 : Number(value);
  const date = typeof value === 'number' ? new Date(millis) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatStamp = (value?: string | number | null) => {
  const date = toDate(value);
  if (!date) return '';
  const day = `${date.getDate()}`.padStart(2, '0');
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${day}/${month} · ${hours}:${minutes}`;
};

export const primaryConversation = (opportunity: Opportunity) =>
  opportunity.conversations?.find(conversation => conversation.primary) ??
  opportunity.conversations?.[0];

export const sortScheduledActions = (actions: ScheduledAction[]) =>
  [...actions].sort(
    (left, right) =>
      (toDate(left.scheduledAt)?.getTime() ?? 0) - (toDate(right.scheduledAt)?.getTime() ?? 0),
  );

export const customerMessageOutsideWindow = ({
  isWhatsappCloud,
  message,
  scheduledAt,
  expiresAt,
}: {
  isWhatsappCloud: boolean;
  message: string;
  scheduledAt: string;
  expiresAt?: string | null;
}) => {
  if (!isWhatsappCloud || !message.trim() || !expiresAt) return false;
  const expires = toDate(expiresAt)?.getTime();
  const scheduled = toDate(scheduledAt)?.getTime();
  if (expires === undefined || scheduled === undefined) return false;
  return scheduled > expires;
};

export const readApiError = (error: unknown, fallback: string) => {
  if (isConnectivityError(error)) return connectivityMessage();
  if (!error || typeof error !== 'object' || !('response' in error)) return fallback;
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (!data || typeof data !== 'object') return fallback;
  if ('error' in data && typeof data.error === 'string' && data.error) return data.error;
  if ('message' in data && typeof data.message === 'string' && data.message) return data.message;
  return fallback;
};

export const emptyChecklist = (): SalesMethodChecklist => ({
  available: false,
  availableMethods: [],
  checklist: [],
  history: [],
});

export const normalizeChecklist = (payload: Partial<SalesMethodChecklist> | null | undefined) => ({
  ...emptyChecklist(),
  ...payload,
  available: payload?.available === true,
  availableMethods: payload?.availableMethods ?? [],
  checklist: payload?.checklist ?? [],
  history: payload?.history ?? [],
});

export const emptyCommercialSidebar = (): CommercialSidebar => ({
  isWhatsappCloud: false,
  inboxId: null,
  whatsappWindowExpiresAt: null,
  opportunities: [],
  stages: [],
});

export const normalizeCommercialSidebar = (
  payload: Partial<CommercialSidebar> | null | undefined,
): CommercialSidebar => ({
  ...emptyCommercialSidebar(),
  ...payload,
  opportunities: payload?.opportunities ?? [],
  stages: payload?.stages ?? [],
});

export const contactLocationLabel = (contact: ContactRecord) => {
  const city = contact.additionalAttributes.city?.trim();
  const country = contact.additionalAttributes.country?.trim();
  const location = contact.additionalAttributes.location?.trim();
  const place = [city, country].filter(Boolean).join(', ') || location || '';
  if (!place) return '';
  const flag = countryFlag(contact.additionalAttributes.countryCode);
  return flag ? `${place} ${flag}` : place;
};

export const hasContactValue = (value?: string | null) => {
  if (!value) return false;
  const text = value.trim();
  return text !== '' && text !== 'null' && text !== 'undefined';
};
