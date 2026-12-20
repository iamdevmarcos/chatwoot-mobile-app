import type { NormalizedTemplate, WhatsAppMessageTemplate } from '@/types/MessageTemplate';
import { isLostStage, isSaleStage } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import {
  extractVariables,
  getTemplates,
  renderTemplatePreview,
} from '@/utils/messageTemplateUtils';

import type { KanbanBoard, KanbanColumn } from './crmTypes';

export type Outcome = 'won' | 'lost';

export const SCHEDULE_PRESET_DAYS = [1, 3, 7, 15, 30] as const;

const SCHEDULE_HOUR = 9;

export function presetScheduleDate(now: Date, days: number) {
  const date = new Date(now);
  date.setDate(date.getDate() + days);
  date.setHours(SCHEDULE_HOUR, 0, 0, 0);
  return date;
}

export function samePresetDay(date: Date, now: Date, days: number) {
  return date.getTime() === presetScheduleDate(now, days).getTime();
}

export function outcomeColumns(board: Pick<KanbanBoard, 'columns'> | null, outcome: Outcome) {
  const matches = outcome === 'won' ? isSaleStage : isLostStage;
  return (board?.columns ?? []).filter((column: KanbanColumn) => matches(column));
}

const MEDIA_HEADER = ['IMAGE', 'VIDEO', 'DOCUMENT'];

export type ScheduleTemplateField =
  | { id: string; kind: 'body' | 'header'; key: string }
  | { id: string; kind: 'media' }
  | { id: string; kind: 'button'; index: number; key: string };

export type ScheduledTemplateParams = {
  name: string;
  language: string;
  category?: string;
  namespace?: string;
  processed_params: Record<string, string>;
  component_params: {
    header: Record<string, string>;
    buttons: Record<string, Record<string, string>>;
  };
};

export const cloudTemplates = (templates: unknown, hiddenIds: unknown): NormalizedTemplate[] => {
  const hidden = new Set((Array.isArray(hiddenIds) ? hiddenIds : []).map(item => String(item)));
  const visible = (Array.isArray(templates) ? templates : []).filter(
    (template): template is WhatsAppMessageTemplate => {
      if (!template || typeof template !== 'object') return false;
      const id = (template as { id?: unknown }).id;
      return id == null || !hidden.has(String(id));
    },
  );
  return getTemplates(visible, undefined);
};

export const scheduleTemplateFields = (template: NormalizedTemplate): ScheduleTemplateField[] => {
  const fields: ScheduleTemplateField[] = [];
  if (template.header?.format === 'TEXT' && template.header.text) {
    extractVariables(template.header.text).forEach(key => {
      fields.push({ id: `header-${key}`, kind: 'header', key });
    });
  } else if (template.header && MEDIA_HEADER.includes(template.header.format)) {
    fields.push({ id: 'header-media', kind: 'media' });
  }
  template.variables.forEach(key => {
    fields.push({ id: `body-${key}`, kind: 'body', key });
  });
  template.buttons?.forEach(button => {
    button.variables?.forEach(key => {
      fields.push({
        id: `button-${button.index}-${key}`,
        kind: 'button',
        index: button.index,
        key,
      });
    });
  });
  return fields;
};

export const scheduledTemplateParams = (
  template: NormalizedTemplate,
  values: Record<string, string>,
): ScheduledTemplateParams => {
  const processed_params: Record<string, string> = {};
  const header: Record<string, string> = {};
  const buttons: Record<string, Record<string, string>> = {};
  scheduleTemplateFields(template).forEach(field => {
    const value = values[field.id]?.trim() ?? '';
    if (field.kind === 'body') processed_params[field.key] = value;
    if (field.kind === 'header') header[field.key] = value;
    if (field.kind === 'media') header.media = value;
    if (field.kind === 'button') {
      const index = String(field.index);
      buttons[index] = { ...buttons[index], [field.key]: value };
    }
  });
  return {
    name: template.name,
    language: template.language,
    category: template.category,
    namespace: template.namespace,
    processed_params,
    component_params: { header, buttons },
  };
};

export const scheduleTemplateMessage = (
  template: NormalizedTemplate,
  values: Record<string, string>,
) => {
  const body: Record<string, string> = {};
  template.variables.forEach(key => {
    body[key] = values[`body-${key}`]?.trim() ?? '';
  });
  return renderTemplatePreview(template.body, body);
};

export const scheduleTemplateReady = (
  template: NormalizedTemplate | null,
  values: Record<string, string>,
) => {
  if (!template) return false;
  return scheduleTemplateFields(template).every(field => Boolean(values[field.id]?.trim()));
};

export const scheduleTemplateValues = (
  template: NormalizedTemplate,
  params: Record<string, unknown>,
) => {
  const processed =
    params.processed_params && typeof params.processed_params === 'object'
      ? (params.processed_params as Record<string, unknown>)
      : {};
  const components =
    params.component_params && typeof params.component_params === 'object'
      ? (params.component_params as Record<string, unknown>)
      : {};
  const header =
    components.header && typeof components.header === 'object'
      ? (components.header as Record<string, unknown>)
      : {};
  const buttons =
    components.buttons && typeof components.buttons === 'object'
      ? (components.buttons as Record<string, unknown>)
      : {};
  const values: Record<string, string> = {};
  scheduleTemplateFields(template).forEach(field => {
    const body = field.kind === 'body' ? processed[field.key] : '';
    const heading = field.kind === 'header' ? header[field.key] : '';
    const media = header.media;
    if (field.kind === 'body' && typeof body === 'string') values[field.id] = body;
    if (field.kind === 'header' && typeof heading === 'string') values[field.id] = heading;
    if (field.kind === 'media' && typeof media === 'string') values[field.id] = media;
    if (field.kind === 'button') {
      const group = buttons[String(field.index)];
      const entry =
        group && typeof group === 'object' ? (group as Record<string, unknown>)[field.key] : '';
      if (typeof entry === 'string') values[field.id] = entry;
    }
  });
  return values;
};

export const whatsappWindowClosed = (expiresAt: string | null, now: Date) => {
  const expires = expiresAt ? new Date(expiresAt).getTime() : Number.NaN;
  return !Number.isFinite(expires) || expires <= now.getTime();
};

export const scheduleWindowIssue = ({
  whatsappCloud,
  message,
  usesTemplate,
  scheduledAt,
  expiresAt,
  now,
}: {
  whatsappCloud: boolean;
  message: string;
  usesTemplate: boolean;
  scheduledAt: Date;
  expiresAt: string | null;
  now: Date;
}): 'closed' | 'outside' | null => {
  if (!whatsappCloud || usesTemplate || !message.trim()) return null;
  if (whatsappWindowClosed(expiresAt, now)) return 'closed';
  const expires = expiresAt ? new Date(expiresAt).getTime() : Number.NaN;
  if (scheduledAt.getTime() >= expires) return 'outside';
  return null;
};

export function detailsChanged(
  saved: { title: string; product: string; service: string; value: number | null },
  draft: { title: string; product: string; service: string; value: number | null },
) {
  return (
    saved.title !== draft.title.trim() ||
    saved.product !== draft.product.trim() ||
    saved.service !== draft.service.trim() ||
    saved.value !== draft.value
  );
}
