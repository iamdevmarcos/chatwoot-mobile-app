import { AxiosError } from 'axios';

import i18n from '@/i18n';
import {
  checklistHasDetails,
  completedChecklistCount,
  contactLocationLabel,
  countryFlag,
  customerMessageOutsideWindow,
  fillScriptPlaceholders,
  formatStamp,
  hasContactValue,
  isGiaStageLocked,
  isLostStage,
  isSaleLocked,
  isSaleStage,
  normalizeChecklist,
  phaseColor,
  readApiError,
  saleFieldsForStage,
  scriptPlaceholders,
  selectableChecklistItems,
  stagesForBoard,
  visibleVariableEntries,
} from '../sidePanelLogic';
import type { ContactRecord, KanbanStage, Opportunity } from '../sidePanelTypes';

const stage = (category: string, extra: KanbanStage['settings'] = {}): KanbanStage => ({
  id: 1,
  name: 'Service',
  boardId: 4,
  boardName: 'Board',
  settings: { stageCategory: category, ...extra },
});

const opportunity = (status: string, category: string): Opportunity => ({
  id: 9,
  stage: stage(category),
  status,
});

describe('side panel logic', () => {
  it('counts completed checklist items including sub items', () => {
    const steps = [
      { id: 'a', completed: true, checklist: [{ id: 'a1', completed: false }] },
      { id: 'b', completed: false },
    ];
    expect(selectableChecklistItems(steps)).toHaveLength(3);
    expect(completedChecklistCount(steps)).toBe(1);
    expect(checklistHasDetails(steps[0])).toBe(true);
    expect(checklistHasDetails(steps[1])).toBe(false);
  });

  it('treats an empty checklist as zero progress', () => {
    expect(completedChecklistCount([])).toBe(0);
    expect(normalizeChecklist(undefined).available).toBe(false);
    expect(normalizeChecklist({ available: true, methodName: '5 Passos' }).checklist).toEqual([]);
  });

  it('extracts script placeholders and ignores markdown links', () => {
    const content = 'Olá [Nome] veja [site](https://cria.chat) e ![foto](img.png)';
    expect(scriptPlaceholders(content)).toEqual(['Nome']);
    expect(fillScriptPlaceholders(content, { Nome: 'Pedro' })).toBe(
      'Olá Pedro veja [site](https://cria.chat) e ![foto](img.png)',
    );
    expect(fillScriptPlaceholders('Oi [Nome]', {})).toBe('Oi ');
  });

  it('hides internal script variables', () => {
    expect(
      visibleVariableEntries({
        'contact.name': 'Pedro',
        'contact.id': 4,
        'agent.email': 'a@b.com',
      }).map(([key]) => key),
    ).toEqual(['contact.name']);
  });

  it('resolves phase colors and falls back when the color is missing', () => {
    expect(phaseColor('teal')).toBe('#12A594');
    expect(phaseColor('#30A46C')).toBe('#30A46C');
    expect(phaseColor(null)).toBe('#1F93FF');
    expect(phaseColor('')).toBe('#1F93FF');
  });

  it('locks gia and closed sale stages for agents', () => {
    const gia = stage('default', { entryAction: { type: 'gia_campaign', enabled: true } });
    expect(isGiaStageLocked(gia, false)).toBe(true);
    expect(isGiaStageLocked(gia, true)).toBe(false);
    expect(isGiaStageLocked(stage('default'), false)).toBe(false);
    expect(isSaleLocked(opportunity('open', 'default'), false)).toBe(false);
    expect(isSaleLocked(opportunity('won', 'default'), false)).toBe(true);
    expect(isSaleLocked(opportunity('open', 'sales'), false)).toBe(true);
    expect(isSaleLocked(opportunity('open', 'sales'), true)).toBe(false);
    expect(isSaleStage(stage('sales_BR'))).toBe(true);
    expect(isLostStage(stage('sales_lost'))).toBe(true);
  });

  it('keeps stages on their own board and reads custom sale fields', () => {
    const stages = [stage('default'), { ...stage('default'), id: 2, boardId: 8 }];
    expect(stagesForBoard(stages, 4).map(item => item.id)).toEqual([1]);
    expect(
      saleFieldsForStage(
        stage('sales_custom', { saleRequiredFields: { invoiceNumber: true, product: false } }),
      ),
    ).toEqual(['invoice_number']);
    expect(saleFieldsForStage(stage('sales'))).toEqual([
      'full_name',
      'document',
      'mobile_phone',
      'invoice_number',
      'value',
    ]);
  });

  it('builds a location label and ignores empty contact values', () => {
    const contact = {
      additionalAttributes: { city: 'Campinas', country: 'Brazil', countryCode: 'BR' },
    } as ContactRecord;
    expect(contactLocationLabel(contact)).toBe('Campinas, Brazil 🇧🇷');
    expect(countryFlag('b')).toBe('');
    expect(countryFlag('BRA')).toBe('');
    expect(hasContactValue('  ')).toBe(false);
    expect(hasContactValue('null')).toBe(false);
    expect(hasContactValue('pedro@fspr.com.br')).toBe(true);
  });

  it('formats stamps and detects a whatsapp message scheduled after the window', () => {
    expect(formatStamp('not-a-date')).toBe('');
    expect(formatStamp(1_700_000_000)).toContain('·');
    expect(
      customerMessageOutsideWindow({
        isWhatsappCloud: true,
        message: 'oi',
        scheduledAt: '2026-11-12T15:00:00.000Z',
        expiresAt: '2026-11-11T15:00:00.000Z',
      }),
    ).toBe(true);
    expect(
      customerMessageOutsideWindow({
        isWhatsappCloud: false,
        message: 'oi',
        scheduledAt: '2026-11-12T15:00:00.000Z',
        expiresAt: '2026-11-11T15:00:00.000Z',
      }),
    ).toBe(false);
    expect(
      customerMessageOutsideWindow({
        isWhatsappCloud: true,
        message: '   ',
        scheduledAt: '2026-11-12T15:00:00.000Z',
        expiresAt: '2026-11-11T15:00:00.000Z',
      }),
    ).toBe(false);
  });

  it('reads an api error and falls back when the body has none', () => {
    expect(readApiError({ response: { data: { error: 'Janela fechada' } } }, 'FALLBACK')).toBe(
      'Janela fechada',
    );
    expect(readApiError({ response: { data: { message: 'Negado' } } }, 'FALLBACK')).toBe('Negado');
    expect(readApiError(new Error('offline'), 'FALLBACK')).toBe('FALLBACK');
    expect(readApiError(new AxiosError('Network Error'), 'FALLBACK')).toBe(
      i18n.t('ERRORS.NETWORK'),
    );
    expect(readApiError({ response: { data: null } }, 'FALLBACK')).toBe('FALLBACK');
  });
});
