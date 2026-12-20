import type { WhatsAppMessageTemplate } from '@/types/MessageTemplate';

import {
  columnEdge,
  columnSettingsPayload,
  giaCanSave,
  giaDraftFrom,
  giaSettingsPayload,
  peekMessages,
  shiftListedCounts,
  shownColumnCount,
  snakeSettings,
  templateFields,
} from '../kanbanColumn';

const template = {
  name: 'boas_vindas',
  status: 'APPROVED',
  category: 'MARKETING',
  language: 'pt_BR',
  components: [
    { type: 'BODY', text: 'Oi {{1}}' },
    { type: 'BUTTONS', buttons: [{ type: 'URL', text: 'Site', url: 'https://cria.chat/{{1}}' }] },
  ],
} as WhatsAppMessageTemplate;

describe('kanban column tools', () => {
  it('keeps template mapping keys while storing settings in snake case', () => {
    const stored = snakeSettings({
      stageCategory: 'default',
      entryAction: {
        whatsappCloud: {
          templateName: 'boas_vindas',
          parameterMappings: { 'header-media': { source: 'literal', value: 'https://cdn/a.png' } },
        },
      },
    }) as {
      stage_category: string;
      entry_action: { whatsapp_cloud: { parameter_mappings: Record<string, { source: string }> } };
    };
    expect(stored.stage_category).toBe('default');
    expect(stored.entry_action.whatsapp_cloud.parameter_mappings['header-media'].source).toBe(
      'literal',
    );
  });

  it('uses the filtered count and moves it with the card', () => {
    expect(shownColumnCount({}, { id: 2, leadsCount: 32 })).toBe(32);
    expect(shownColumnCount({ 2: 4 }, { id: 2, leadsCount: 32 })).toBe(4);
    expect(shiftListedCounts({ 2: 4, 5: 1 }, 2, 5)).toEqual({ 2: 3, 5: 2 });
    expect(columnEdge([2, 5, 9], 5)).toEqual({ index: 1, isFirst: false, isLast: false });
    expect(columnEdge([2], 2)).toEqual({ index: 0, isFirst: true, isLast: true });
  });

  it('reads a body variable and blocks an enabled cloud campaign without a mapping', () => {
    const fields = templateFields(template);
    expect(fields.map(field => field.mappingKey)).toEqual(['1', 'button-0-1']);
    const draft = giaDraftFrom({
      entryAction: { enabled: true, whatsappCloud: { templateName: 'boas_vindas' } },
    });
    expect(giaCanSave(draft, true, fields)).toBe(false);
    expect(giaCanSave({ ...draft, enabled: false }, true, fields)).toBe(true);
    const saved = giaSettingsPayload({}, { ...draft, enabled: false }) as {
      entry_action: { enabled: boolean; type: string };
    };
    expect(saved.entry_action).toMatchObject({ type: 'gia_campaign', enabled: false });
  });

  it('keeps the sale requirements inside the column settings', () => {
    const settings = columnSettingsPayload(
      { stageCategory: 'default' },
      'sales_custom',
      { invoice_number: true },
      { invoice_number: false },
    ) as {
      stage_category: string;
      invoice_required: boolean;
      sale_required_fields: { invoice_number: boolean };
    };
    expect(settings.stage_category).toBe('sales_custom');
    expect(settings.invoice_required).toBe(true);
    expect(settings.sale_required_fields.invoice_number).toBe(true);
  });

  it('reads a preview page without treating activity as a reply', () => {
    const messages = peekMessages([
      { id: 3, messageType: 0, content: 'Oi', createdAt: 10, private: false },
      { id: 4, messageType: 2, content: 'Conversa resolvida', createdAt: 11 },
      { id: 'nope' },
    ]);
    expect(messages.map(message => message.kind)).toEqual(['incoming', 'activity']);
    expect(messages[0].text).toBe('Oi');
  });

  it('keeps the image url from a preview attachment', () => {
    const messages = peekMessages([
      {
        id: 8,
        messageType: 0,
        content: '',
        createdAt: 12,
        attachments: [
          {
            fileType: 'image',
            dataUrl: 'https://cdn.example/car.jpg',
            thumbUrl: 'https://cdn.example/car-thumb.jpg',
          },
        ],
      },
      {
        id: 9,
        messageType: 0,
        content: '',
        createdAt: 13,
        attachments: [{ fileType: 'image', dataUrl: '', thumbUrl: '' }],
      },
    ]);
    expect(messages[0].images).toEqual(['https://cdn.example/car.jpg']);
    expect(messages[1].images).toEqual([]);
    expect(messages[1].attachment).toBe('image');
  });

  it('keeps the audio url from a preview attachment', () => {
    const messages = peekMessages([
      {
        id: 10,
        messageType: 0,
        content: '',
        createdAt: 14,
        attachments: [
          {
            fileType: 'audio',
            dataUrl: 'https://cdn.example/voice.ogg',
            extension: 'ogg',
          },
        ],
      },
      {
        id: 11,
        messageType: 0,
        content: '',
        createdAt: 15,
        attachments: [{ fileType: 'audio', dataUrl: '', extension: 'ogg' }],
      },
    ]);
    expect(messages[0].audios).toEqual([
      { url: 'https://cdn.example/voice.ogg', extension: 'ogg' },
    ]);
    expect(messages[1].audios).toEqual([]);
    expect(messages[1].attachment).toBe('audio');
  });
});
