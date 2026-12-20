import type { WhatsAppMessageTemplate } from '@/types/MessageTemplate';

export const STAGE_CATEGORIES = [
  'default',
  'sales',
  'sales_BR',
  'sales_lost',
  'sales_custom',
] as const;

export const COLUMN_COLORS = [
  '#1F93FF',
  '#70F250',
  '#6D37FF',
  '#1668B8',
  '#1F7A30',
  '#B35400',
  '#C9251B',
  '#E5484D',
  '#F5A524',
  '#889096',
];

export const SALE_FIELDS = [
  'full_name',
  'document',
  'mobile_phone',
  'invoice_number',
  'product',
  'product_item_id',
  'value',
  'third_party_document',
] as const;

export const GIA_SOURCES = [
  'account.brand',
  'contact.first_name',
  'contact.name',
  'contact.phone_number',
  'contact.email',
  'opportunity.title',
  'opportunity.product',
  'opportunity.value',
  'record.created_at.day',
  'record.created_at.month',
  'opportunity.last_customer_contact_at.day',
  'opportunity.last_customer_contact_at.month',
  'current_date.day',
  'current_date.month',
  'literal',
] as const;

const MEDIA_FORMATS = ['IMAGE', 'VIDEO', 'DOCUMENT'];
const PREVIEW_PAGE = 25;

export type TemplateField = {
  id: string;
  component: 'header' | 'body' | 'buttons';
  key: string;
  index?: string;
  mappingKey: string;
};

export type GiaMapping = { source?: string; value?: string };

export type GiaDraft = {
  type: 'gia_campaign';
  enabled: boolean;
  configurationSet: string;
  campaignName: string;
  priority: number;
  otherProvider: { messageType: 'direct_message' | 'system_with_ai'; content: string };
  whatsappCloud: {
    templateName: string;
    templateLanguage: string;
    parameterMappings: Record<string, GiaMapping>;
  };
};

export type PeekAudio = {
  url: string;
  extension: string;
};

export type PeekMessage = {
  id: number;
  kind: 'incoming' | 'outgoing' | 'activity';
  text: string;
  attachment: string;
  images: string[];
  audios: PeekAudio[];
  createdAt: number | string;
  private: boolean;
};

const record = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const text = (value: unknown) => (typeof value === 'string' ? value : '');

const snakeKey = (key: string) => key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);

export const snakeSettings = (value: unknown, preserveKeys = false): unknown => {
  if (Array.isArray(value)) return value.map(item => snakeSettings(item, preserveKeys));
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, child]) => [
      preserveKeys ? key : snakeKey(key),
      snakeSettings(
        child,
        preserveKeys || key === 'parameterMappings' || key === 'parameter_mappings',
      ),
    ]),
  );
};

export const shiftListedCounts = (
  counts: Record<number, number>,
  fromId: number,
  toId?: number,
) => {
  const next = { ...counts, [fromId]: Math.max(0, (counts[fromId] ?? 0) - 1) };
  if (toId && toId !== fromId) next[toId] = (next[toId] ?? 0) + 1;
  return next;
};

export const columnEdge = (ids: number[], columnId: number) => {
  const index = ids.indexOf(columnId);
  return {
    index,
    isFirst: index <= 0,
    isLast: index < 0 || index === ids.length - 1,
  };
};

export const shownColumnCount = (
  counts: Record<number, number>,
  column: { id: number; leadsCount: number },
) => counts[column.id] ?? column.leadsCount;

const booleanMap = (value: unknown) =>
  Object.fromEntries(
    Object.entries(record(value)).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
    ),
  );

export const saleFieldState = (settings: Record<string, unknown>) => ({
  required: booleanMap(settings.saleRequiredFields),
  visible: booleanMap(settings.saleVisibleFields),
});

export const columnSettingsPayload = (
  source: Record<string, unknown>,
  category: string,
  required: Record<string, boolean>,
  visible: Record<string, boolean>,
) => {
  const sale = ['sales', 'sales_BR'].includes(category);
  return snakeSettings({
    ...source,
    stageCategory: category,
    invoiceRequired: category === 'sales_custom' ? required.invoice_number === true : sale,
    ...(category === 'sales_custom'
      ? { saleRequiredFields: required, saleVisibleFields: visible }
      : {}),
  });
};

const variableKeys = (value: unknown) =>
  text(value)
    .match(/{{([^}]+)}}/g)
    ?.map(match => match.replace(/{{|}}/g, '').trim()) ?? [];

export const templateFields = (
  template: WhatsAppMessageTemplate | null | undefined,
): TemplateField[] => {
  const fields: TemplateField[] = [];
  template?.components?.forEach(component => {
    if (component.type === 'HEADER') {
      if (component.format === 'TEXT') {
        variableKeys(component.text).forEach(key => {
          fields.push({
            id: `header-${key}`,
            component: 'header',
            key,
            mappingKey: `header-${key}`,
          });
        });
      } else if (component.format && MEDIA_FORMATS.includes(component.format)) {
        fields.push({
          id: 'header-media',
          component: 'header',
          key: 'media',
          mappingKey: 'header-media',
        });
      } else if (component.format === 'LOCATION') {
        ['latitude', 'longitude', 'name', 'address'].forEach(key => {
          const id = `header-location-${key}`;
          fields.push({ id, component: 'header', key, mappingKey: id });
        });
      }
    }
    if (component.type === 'BODY') {
      variableKeys(component.text).forEach(key => {
        fields.push({ id: `body-${key}`, component: 'body', key, mappingKey: key });
      });
    }
    if (component.type === 'BUTTONS' && template.category !== 'AUTHENTICATION') {
      component.buttons?.forEach((button, index) => {
        variableKeys(button.url).forEach(key => {
          const id = `button-${index}-${key}`;
          fields.push({
            id,
            component: 'buttons',
            key,
            index: String(index),
            mappingKey: id,
          });
        });
      });
    }
  });
  return fields;
};

export const approvedTemplates = (templates: WhatsAppMessageTemplate[] | undefined) =>
  (templates ?? []).filter(template => template.status?.toLowerCase() === 'approved');

const mappingsOf = (value: unknown): Record<string, GiaMapping> =>
  Object.fromEntries(
    Object.entries(record(value)).map(([key, mapping]) => {
      const item = record(mapping);
      return [key, { source: text(item.source), value: text(item.value) }];
    }),
  );

export const giaDraftFrom = (settings: Record<string, unknown>): GiaDraft => {
  const entry = record(settings.entryAction);
  const other = record(entry.otherProvider);
  const cloud = record(entry.whatsappCloud);
  const messageType =
    text(other.messageType) === 'system_with_ai' ? 'system_with_ai' : 'direct_message';
  const priority = Number(entry.priority);
  return {
    type: 'gia_campaign',
    enabled: entry.enabled === true,
    configurationSet: text(entry.configurationSet) || 'main',
    campaignName: text(entry.campaignName) || 'main',
    priority: Number.isFinite(priority) && priority > 0 ? priority : 3,
    otherProvider: { messageType, content: text(other.content) },
    whatsappCloud: {
      templateName: text(cloud.templateName),
      templateLanguage: text(cloud.templateLanguage),
      parameterMappings: mappingsOf(cloud.parameterMappings),
    },
  };
};

export const giaCanSave = (draft: GiaDraft, isCloud: boolean, fields: TemplateField[]) => {
  if (!draft.enabled || !isCloud) return true;
  if (!draft.whatsappCloud.templateName) return false;
  return fields.every(field => {
    const mapping = draft.whatsappCloud.parameterMappings[field.mappingKey];
    return Boolean(mapping?.source && (mapping.source !== 'literal' || mapping.value?.trim()));
  });
};

export const giaSettingsPayload = (source: Record<string, unknown>, draft: GiaDraft) =>
  snakeSettings({ ...source, entryAction: draft });

const peekKind = (value: unknown): PeekMessage['kind'] => {
  if (value === 0 || value === 'incoming') return 'incoming';
  if (value === 2 || value === 'activity') return 'activity';
  return 'outgoing';
};

const peekImageUrl = (attachment: Record<string, unknown>) =>
  text(attachment.dataUrl) || text(attachment.thumbUrl);

export const peekMessages = (value: unknown): PeekMessage[] =>
  list(value)
    .map(item => {
      const message = record(item);
      const attachments = list(message.attachments).map(record);
      const createdAt = message.createdAt;
      return {
        id: typeof message.id === 'number' ? message.id : Number(message.id) || 0,
        kind: peekKind(message.messageType),
        text: text(message.content).trim(),
        attachment: text(attachments[0]?.fileType),
        images: attachments
          .filter(attachment => text(attachment.fileType) === 'image')
          .map(peekImageUrl)
          .filter(Boolean),
        audios: attachments
          .filter(attachment => text(attachment.fileType) === 'audio')
          .map(attachment => ({
            url: text(attachment.dataUrl),
            extension: text(attachment.extension),
          }))
          .filter(audio => audio.url),
        createdAt: typeof createdAt === 'number' || typeof createdAt === 'string' ? createdAt : '',
        private: message.private === true,
      };
    })
    .filter(message => message.id > 0);

export const peekContactName = (meta: unknown) => text(record(record(meta).contact).name);

export const previewPageSize = PREVIEW_PAGE;

export const columnDetail = (value: unknown) => {
  const column = record(value);
  return {
    description: text(column.description),
    sourceSettings: record(column.settings),
  };
};
