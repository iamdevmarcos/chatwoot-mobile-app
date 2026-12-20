import { useTailwind } from '@/theme/useTailwind';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import i18n from '@/i18n';
import type { NormalizedTemplate } from '@/types/MessageTemplate';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import {
  LOSS_REASONS,
  formatStamp,
  saleFieldsForStage,
} from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type {
  KanbanStage,
  LossReason,
  SaleFieldKey,
} from '@/screens/chat-screen/side-panels/sidePanelTypes';

import { maskBrlInput, stageMoveOptions } from '../crmModel';
import type { CrmOpportunity, KanbanBoard } from '../crmTypes';
import {
  SCHEDULE_PRESET_DAYS,
  presetScheduleDate,
  samePresetDay,
  scheduleTemplateFields,
  scheduleTemplateMessage,
  scheduleTemplateReady,
  scheduleWindowIssue,
  scheduledTemplateParams,
  whatsappWindowClosed,
  type ScheduleTemplateField,
  type ScheduledTemplateParams,
} from '../opportunityModel';
import { CRM_TONES, CrmButton, CrmField, FilterChip, SheetRow, SheetTitle } from './crmUi';

export type DetailsDraft = { title: string; product: string; service: string; value: string };
export type SaleDraft = Partial<Record<SaleFieldKey, string>>;
export type ScheduleDraft = {
  date: Date;
  privateNote: string;
  customerMessage: string;
  templateParams: ScheduledTemplateParams | null;
};

const SALE_LABEL: Record<SaleFieldKey, string> = {
  full_name: 'SIDE_PANEL.SALE_FULL_NAME',
  document: 'SIDE_PANEL.SALE_DOCUMENT',
  mobile_phone: 'SIDE_PANEL.SALE_PHONE',
  invoice_number: 'SIDE_PANEL.SALE_INVOICE',
  value: 'SIDE_PANEL.SALE_VALUE',
  product: 'SIDE_PANEL.SALE_PRODUCT',
};

const saleKeyboard = (field: SaleFieldKey) => {
  if (field === 'value') return 'decimal-pad';
  if (field === 'mobile_phone') return 'phone-pad';
  return 'default';
};

const presetLabel = (days: number) =>
  days === 1 ? i18n.t('CRM.WHEN_TOMORROW') : i18n.t('CRM.WHEN_DAYS', { count: days });

const moveHint = (kind: string, reason?: string) => {
  if (kind === 'same') return i18n.t('CRM.STAGE_CURRENT');
  if (reason === 'gia_locked') return i18n.t('CRM.MANAGER_ONLY');
  if (kind === 'sale') return i18n.t('CRM.NEEDS_SALE');
  if (kind === 'lost') return i18n.t('CRM.NEEDS_REASON');
  return undefined;
};

const SheetBody = ({
  title,
  body,
  children,
  footer,
}: {
  title: string;
  body?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) => {
  const tailwind = useTailwind();
  return (
    <ScrollView
      style={{ flexGrow: 0 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={tailwind.style('pb-8')}>
      <SheetTitle title={title} body={body} />
      {children}
      {footer ? <View style={tailwind.style('px-5 mt-2')}>{footer}</View> : null}
    </ScrollView>
  );
};

export const DetailsSheet = ({
  initial,
  busy,
  onSave,
}: {
  initial: DetailsDraft;
  busy: boolean;
  onSave: (draft: DetailsDraft) => void;
}) => {
  const tailwind = useTailwind();
  const [draft, setDraft] = useState(initial);
  const set = (key: keyof DetailsDraft) => (value: string) =>
    setDraft(current => ({ ...current, [key]: value }));
  return (
    <SheetBody
      title={i18n.t('CRM.EDIT_DETAILS')}
      footer={
        <CrmButton
          testID="crm-details-save"
          label={i18n.t('CRM.SAVE')}
          busy={busy}
          onPress={() => onSave(draft)}
        />
      }>
      <View style={tailwind.style('px-5')}>
        <CrmField
          label={i18n.t('CRM.TITLE_FIELD')}
          value={draft.title}
          onChangeText={set('title')}
          placeholder={i18n.t('CRM.TITLE_PLACEHOLDER')}
        />
        <CrmField
          label={i18n.t('CRM.VALUE')}
          value={draft.value}
          onChangeText={value => set('value')(maskBrlInput(value))}
          keyboardType="number-pad"
          placeholder="R$ 0,00"
        />
        <CrmField
          label={i18n.t('CRM.PRODUCT')}
          value={draft.product}
          onChangeText={set('product')}
        />
        <CrmField
          label={i18n.t('CRM.SERVICE')}
          value={draft.service}
          onChangeText={set('service')}
        />
      </View>
    </SheetBody>
  );
};

export const StageSheet = ({
  opportunity,
  board,
  isAdmin,
  onlyIds,
  title,
  onPick,
}: {
  opportunity: CrmOpportunity;
  board: KanbanBoard;
  isAdmin: boolean;
  onlyIds?: number[];
  title: string;
  onPick: (stage: KanbanStage) => void;
}) => {
  const options = stageMoveOptions(opportunity, board, isAdmin).filter(
    option => !onlyIds || onlyIds.includes(option.column.id),
  );
  return (
    <SheetBody title={title}>
      {options.map(option => (
        <SheetRow
          key={option.column.id}
          testID="crm-stage-option"
          label={option.column.name}
          dot={option.column.color}
          hint={moveHint(option.decision.kind, option.decision.reason)}
          selected={option.decision.kind === 'same'}
          locked={option.decision.kind === 'blocked'}
          onPress={() => {
            if (option.decision.kind !== 'same') onPick(option.stage);
          }}
        />
      ))}
    </SheetBody>
  );
};

export const SaleSheet = ({
  stage,
  busy,
  onConfirm,
}: {
  stage: KanbanStage;
  busy: boolean;
  onConfirm: (draft: SaleDraft) => void;
}) => {
  const tailwind = useTailwind();
  const [draft, setDraft] = useState<SaleDraft>({});
  const fields = saleFieldsForStage(stage);
  return (
    <SheetBody
      title={i18n.t('CRM.WON_TITLE')}
      body={i18n.t('CRM.WON_BODY', { stage: stage.name })}
      footer={
        <CrmButton
          testID="crm-sale-confirm"
          label={i18n.t('CRM.WON_CONFIRM')}
          busy={busy}
          onPress={() => onConfirm(draft)}
        />
      }>
      <View style={tailwind.style('px-5')}>
        {fields.map(field => (
          <CrmField
            key={field}
            label={i18n.t(SALE_LABEL[field])}
            value={draft[field] ?? ''}
            keyboardType={saleKeyboard(field)}
            onChangeText={value => setDraft(current => ({ ...current, [field]: value }))}
          />
        ))}
      </View>
    </SheetBody>
  );
};

export const LostSheet = ({
  stage,
  busy,
  onConfirm,
}: {
  stage: KanbanStage;
  busy: boolean;
  onConfirm: (reason: LossReason, notes: string) => void;
}) => {
  const tailwind = useTailwind();
  const [reason, setReason] = useState<LossReason | null>(null);
  const [notes, setNotes] = useState('');
  return (
    <SheetBody
      title={i18n.t('CRM.LOST_TITLE')}
      body={i18n.t('CRM.LOST_BODY', { stage: stage.name })}
      footer={
        <CrmButton
          testID="crm-lost-confirm"
          label={i18n.t('CRM.LOST_CONFIRM')}
          tone="destructive"
          busy={busy}
          disabled={!reason}
          onPress={() => {
            if (reason) onConfirm(reason, notes);
          }}
        />
      }>
      <View style={tailwind.style('flex-row flex-wrap px-5 mb-3')}>
        {LOSS_REASONS.map(item => (
          <View key={item} style={tailwind.style('mb-2')}>
            <FilterChip
              testID="crm-lost-reason"
              label={i18n.t(`SIDE_PANEL.LOSS.${item.toUpperCase()}`)}
              selected={item === reason}
              onPress={() => setReason(item)}
            />
          </View>
        ))}
      </View>
      <View style={tailwind.style('px-5')}>
        <CrmField
          label={i18n.t(reason === 'other' ? 'CRM.LOST_NOTES_REQUIRED' : 'CRM.LOST_NOTES_OPTIONAL')}
          value={notes}
          onChangeText={setNotes}
          multiline
        />
      </View>
    </SheetBody>
  );
};

const templateKeyOf = (template: NormalizedTemplate) => `${template.name}:${template.language}`;

const templateFieldLabel = (field: ScheduleTemplateField) => {
  if (field.kind === 'header') return i18n.t('CRM.SCHEDULE_TEMPLATE_HEADER', { key: field.key });
  if (field.kind === 'media') return i18n.t('CRM.SCHEDULE_TEMPLATE_MEDIA');
  if (field.kind === 'button') {
    return i18n.t('CRM.SCHEDULE_TEMPLATE_BUTTON', { index: field.index + 1, key: field.key });
  }
  return `{{${field.key}}}`;
};

export const ScheduleSheet = ({
  busy,
  now,
  whatsappCloud = false,
  windowExpiresAt = null,
  templates = [],
  onConfirm,
}: {
  busy: boolean;
  now: Date;
  whatsappCloud?: boolean;
  windowExpiresAt?: string | null;
  templates?: NormalizedTemplate[];
  onConfirm: (draft: ScheduleDraft) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [date, setDate] = useState(() => presetScheduleDate(now, 1));
  const [picking, setPicking] = useState(false);
  const [privateNote, setPrivateNote] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [mode, setMode] = useState<'text' | 'template'>(
    whatsappCloud && whatsappWindowClosed(windowExpiresAt, now) ? 'template' : 'text',
  );
  const [selectedKey, setSelectedKey] = useState('');
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const custom = !SCHEDULE_PRESET_DAYS.some(days => samePresetDay(date, now, days));
  const usesTemplate = whatsappCloud && mode === 'template';
  const selected = templates.find(template => templateKeyOf(template) === selectedKey) ?? null;
  const fields = selected ? scheduleTemplateFields(selected) : [];
  const templateReady = scheduleTemplateReady(selected, templateValues);
  const windowIssue = scheduleWindowIssue({
    whatsappCloud,
    message: customerMessage,
    usesTemplate,
    scheduledAt: date,
    expiresAt: windowExpiresAt,
    now,
  });
  const hasContent =
    Boolean(privateNote.trim()) ||
    (!usesTemplate && Boolean(customerMessage.trim())) ||
    templateReady;
  return (
    <SheetBody
      title={i18n.t('CRM.SCHEDULE_TITLE')}
      body={i18n.t('CRM.SCHEDULE_BODY')}
      footer={
        <CrmButton
          testID="crm-schedule-confirm"
          label={i18n.t('CRM.SCHEDULE_CONFIRM', { when: formatStamp(date.toISOString()) })}
          busy={busy}
          disabled={
            !hasContent ||
            Boolean(windowIssue) ||
            (usesTemplate && Boolean(selected) && !templateReady)
          }
          onPress={() =>
            onConfirm({
              date,
              privateNote,
              customerMessage:
                usesTemplate && selected
                  ? scheduleTemplateMessage(selected, templateValues)
                  : customerMessage,
              templateParams:
                usesTemplate && selected && templateReady
                  ? scheduledTemplateParams(selected, templateValues)
                  : null,
            })
          }
        />
      }>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={tailwind.style('px-5 mb-3')}>
        {SCHEDULE_PRESET_DAYS.map(days => (
          <FilterChip
            key={days}
            testID="crm-schedule-preset"
            label={presetLabel(days)}
            selected={samePresetDay(date, now, days)}
            onPress={() => {
              setPicking(false);
              setDate(presetScheduleDate(now, days));
            }}
          />
        ))}
        <FilterChip
          testID="crm-schedule-custom"
          label={custom ? formatStamp(date.toISOString()) : i18n.t('CRM.WHEN_CUSTOM')}
          selected={custom || picking}
          onPress={() => setPicking(open => !open)}
        />
      </ScrollView>
      {picking ? (
        <View style={tailwind.style('px-5 mb-3')}>
          <DateTimePicker
            value={date}
            mode="datetime"
            minimumDate={now}
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            accentColor={palette.check}
            onChange={(_event, picked) => {
              if (Platform.OS !== 'ios') setPicking(false);
              if (picked) setDate(picked);
            }}
          />
        </View>
      ) : null}
      <View style={tailwind.style('px-5')}>
        <CrmField
          label={i18n.t('CRM.SCHEDULE_REMINDER')}
          value={privateNote}
          onChangeText={setPrivateNote}
          placeholder={i18n.t('CRM.SCHEDULE_REMINDER_HINT')}
        />
        <Text
          style={[tailwind.style('text-xs font-inter-medium-24 mb-1.5'), { color: palette.muted }]}>
          {i18n.t('CRM.SCHEDULE_MESSAGE')}
        </Text>
        {whatsappCloud ? (
          <View style={tailwind.style('flex-row mb-3')}>
            <FilterChip
              testID="crm-schedule-text"
              label={i18n.t('CRM.SCHEDULE_MESSAGE_TEXT')}
              selected={!usesTemplate}
              onPress={() => setMode('text')}
            />
            <FilterChip
              testID="crm-schedule-template"
              label={i18n.t('CRM.SCHEDULE_MESSAGE_TEMPLATE')}
              selected={usesTemplate}
              onPress={() => setMode('template')}
            />
          </View>
        ) : null}
        {usesTemplate ? (
          <View style={tailwind.style('mb-3')}>
            {whatsappWindowClosed(windowExpiresAt, now) ? (
              <Text
                style={[
                  tailwind.style('text-sm font-inter-normal-20 mb-3'),
                  { color: CRM_TONES.error },
                ]}>
                {i18n.t('CRM.SCHEDULE_WINDOW_CLOSED')}
              </Text>
            ) : null}
            {templates.length === 0 ? (
              <Text
                style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULE_TEMPLATE_EMPTY')}
              </Text>
            ) : (
              templates.map(template => {
                const key = templateKeyOf(template);
                const chosen = key === selectedKey;
                return (
                  <Pressable
                    key={key}
                    testID="crm-schedule-template-option"
                    accessibilityRole="button"
                    accessibilityState={{ selected: chosen }}
                    onPress={() => {
                      setSelectedKey(key);
                      setTemplateValues({});
                    }}
                    style={[
                      tailwind.style('flex-row items-center min-h-[44px] px-3 mb-2 rounded-2xl'),
                      { backgroundColor: chosen ? CRM_TONES.neonTint : palette.field },
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        tailwind.style('flex-1 text-sm font-inter-medium-24 mr-2'),
                        { color: palette.ink },
                      ]}>
                      {template.name}
                    </Text>
                    <Text
                      style={[
                        tailwind.style('text-xs font-inter-normal-20'),
                        { color: palette.muted },
                      ]}>
                      {template.language}
                    </Text>
                  </Pressable>
                );
              })
            )}
            {fields.map(field => (
              <CrmField
                key={field.id}
                label={templateFieldLabel(field)}
                value={templateValues[field.id] ?? ''}
                onChangeText={value =>
                  setTemplateValues(current => ({ ...current, [field.id]: value }))
                }
              />
            ))}
          </View>
        ) : (
          <CrmField
            label={whatsappCloud ? '' : i18n.t('CRM.SCHEDULE_MESSAGE')}
            value={customerMessage}
            onChangeText={setCustomerMessage}
            placeholder={i18n.t('CRM.SCHEDULE_MESSAGE_HINT')}
            multiline
          />
        )}
        {windowIssue ? (
          <Text
            style={[
              tailwind.style('text-sm font-inter-normal-20 mb-3'),
              { color: CRM_TONES.error },
            ]}>
            {i18n.t(
              windowIssue === 'closed' ? 'CRM.SCHEDULE_WINDOW_CLOSED' : 'CRM.SCHEDULE_WINDOW_LIMIT',
            )}
          </Text>
        ) : null}
      </View>
    </SheetBody>
  );
};

export const NoteSheet = ({ busy, onSave }: { busy: boolean; onSave: (text: string) => void }) => {
  const tailwind = useTailwind();
  const [text, setText] = useState('');
  return (
    <SheetBody
      title={i18n.t('CRM.NOTE_TITLE')}
      body={i18n.t('CRM.NOTE_BODY')}
      footer={
        <CrmButton
          testID="crm-note-save"
          label={i18n.t('CRM.NOTE_SAVE')}
          busy={busy}
          disabled={!text.trim()}
          onPress={() => onSave(text)}
        />
      }>
      <View style={tailwind.style('px-5')}>
        <CrmField
          label={i18n.t('CRM.NOTE')}
          value={text}
          onChangeText={setText}
          placeholder={i18n.t('CRM.NOTE_HINT')}
          multiline
          autoFocus
        />
      </View>
    </SheetBody>
  );
};

export const ArchiveSheet = ({
  name,
  busy,
  onArchive,
}: {
  name: string;
  busy: boolean;
  onArchive: () => void;
}) => (
  <SheetBody
    title={i18n.t('CRM.ARCHIVE_TITLE', { name })}
    body={i18n.t('CRM.ARCHIVE_CONFIRM')}
    footer={
      <CrmButton
        testID="crm-archive-confirm"
        label={i18n.t('CRM.ARCHIVE')}
        tone="destructive"
        busy={busy}
        onPress={onArchive}
      />
    }
  />
);
