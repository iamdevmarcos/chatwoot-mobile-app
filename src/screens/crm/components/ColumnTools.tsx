import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import type { WhatsAppMessageTemplate } from '@/types/MessageTemplate';

import type { KanbanColumn } from '../crmTypes';
import {
  COLUMN_COLORS,
  GIA_SOURCES,
  SALE_FIELDS,
  STAGE_CATEGORIES,
  approvedTemplates,
  columnEdge,
  columnSettingsPayload,
  giaCanSave,
  giaDraftFrom,
  saleFieldState,
  templateFields,
  type GiaDraft,
} from '../kanbanColumn';
import { CRM_TONES, ScalePressable, SheetRow, SheetTitle } from './crmUi';

const SOURCE_KEY: Record<(typeof GIA_SOURCES)[number], string> = {
  'account.brand': 'CRM.GIA_SOURCE_BRAND',
  'contact.first_name': 'CRM.GIA_SOURCE_FIRST_NAME',
  'contact.name': 'CRM.GIA_SOURCE_NAME',
  'contact.phone_number': 'CRM.GIA_SOURCE_PHONE',
  'contact.email': 'CRM.GIA_SOURCE_EMAIL',
  'opportunity.title': 'CRM.GIA_SOURCE_TITLE',
  'opportunity.product': 'CRM.GIA_SOURCE_PRODUCT',
  'opportunity.value': 'CRM.GIA_SOURCE_VALUE',
  'record.created_at.day': 'CRM.GIA_SOURCE_RECORD_DAY',
  'record.created_at.month': 'CRM.GIA_SOURCE_RECORD_MONTH',
  'opportunity.last_customer_contact_at.day': 'CRM.GIA_SOURCE_CONTACT_DAY',
  'opportunity.last_customer_contact_at.month': 'CRM.GIA_SOURCE_CONTACT_MONTH',
  'current_date.day': 'CRM.GIA_SOURCE_TODAY_DAY',
  'current_date.month': 'CRM.GIA_SOURCE_TODAY_MONTH',
  literal: 'CRM.GIA_SOURCE_LITERAL',
};

const FIELD_KEY: Record<(typeof SALE_FIELDS)[number], string> = {
  full_name: 'CRM.FIELD_FULL_NAME',
  document: 'CRM.FIELD_DOCUMENT',
  mobile_phone: 'CRM.FIELD_MOBILE_PHONE',
  invoice_number: 'CRM.FIELD_INVOICE_NUMBER',
  product: 'CRM.FIELD_PRODUCT',
  product_item_id: 'CRM.FIELD_PRODUCT_ITEM',
  value: 'CRM.FIELD_VALUE',
  third_party_document: 'CRM.FIELD_THIRD_PARTY',
};

const categoryKey = (category: (typeof STAGE_CATEGORIES)[number]) =>
  `CRM.CATEGORY_${category === 'sales_BR' ? 'SALES_BR' : category.toUpperCase()}`;

const Field = ({
  label,
  value,
  onChangeText,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View style={tailwind.style('px-5 mb-3')}>
      <Text
        style={[tailwind.style('text-xs font-inter-medium-24 mb-1'), { color: palette.subtle }]}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        placeholderTextColor={palette.subtle}
        style={[
          tailwind.style('rounded-xl px-3 text-base font-inter-normal-20'),
          {
            minHeight: multiline ? 96 : 44,
            paddingVertical: 10,
            color: palette.ink,
            backgroundColor: palette.field,
            textAlignVertical: multiline ? 'top' : 'center',
          },
        ]}
      />
    </View>
  );
};

const EditForm = ({
  column,
  description,
  restrictProducts,
  busy,
  creating,
  onSave,
}: {
  column: KanbanColumn;
  description: string;
  restrictProducts: boolean;
  busy: boolean;
  creating?: boolean;
  onSave: (column: Record<string, unknown>) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const initial = saleFieldState(column.sourceSettings);
  const [name, setName] = useState(column.name);
  const [details, setDetails] = useState(description);
  const [color, setColor] = useState(column.color);
  const [category, setCategory] = useState(column.settings.stageCategory || 'default');
  const [required, setRequired] = useState(initial.required);
  const [visible] = useState(initial.visible);

  useEffect(() => {
    setDetails(current => current || description);
  }, [description]);

  const fields = SALE_FIELDS.filter(field =>
    restrictProducts ? field !== 'product' : field !== 'product_item_id',
  );

  return (
    <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
      <SheetTitle
        title={i18n.t(creating ? 'CRM.COLUMN_ADD' : 'CRM.COLUMN_EDIT')}
        body={creating ? undefined : column.name}
      />
      <Field label={i18n.t('CRM.COLUMN_NAME')} value={name} onChangeText={setName} />
      <Field
        label={i18n.t('CRM.COLUMN_DESCRIPTION')}
        value={details}
        onChangeText={setDetails}
        multiline
      />
      <Text
        style={[
          tailwind.style('px-5 mb-2 text-xs font-inter-medium-24'),
          { color: palette.subtle },
        ]}>
        {i18n.t('CRM.COLUMN_COLOR')}
      </Text>
      <View style={tailwind.style('flex-row flex-wrap px-5 mb-3')}>
        {COLUMN_COLORS.map(item => (
          <Pressable
            key={item}
            accessibilityRole="button"
            accessibilityState={{ selected: item === color }}
            onPress={() => setColor(item)}
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              marginRight: 8,
              marginBottom: 8,
              backgroundColor: item,
              borderWidth: item === color ? 2 : 0,
              borderColor: palette.ink,
            }}
          />
        ))}
      </View>
      <Text
        style={[
          tailwind.style('px-5 mb-1 text-xs font-inter-medium-24'),
          { color: palette.subtle },
        ]}>
        {i18n.t('CRM.COLUMN_CATEGORY')}
      </Text>
      {STAGE_CATEGORIES.map(item => (
        <SheetRow
          key={item}
          label={i18n.t(categoryKey(item))}
          selected={item === category}
          onPress={() => setCategory(item)}
        />
      ))}
      {category === 'sales_custom' ? (
        <View style={tailwind.style('mt-2')}>
          <Text
            style={[
              tailwind.style('px-5 mb-1 text-xs font-inter-medium-24'),
              { color: palette.subtle },
            ]}>
            {i18n.t('CRM.SALE_FIELDS_HINT')}
          </Text>
          {fields.map(field => (
            <View key={field} style={tailwind.style('px-5 h-12 flex-row items-center')}>
              <Text
                style={[
                  tailwind.style('flex-1 text-base font-inter-normal-20'),
                  { color: palette.ink },
                ]}>
                {i18n.t(FIELD_KEY[field])}
              </Text>
              <Switch
                value={required[field] === true}
                onValueChange={value => setRequired(current => ({ ...current, [field]: value }))}
              />
            </View>
          ))}
        </View>
      ) : null}
      <ScalePressable
        accessibilityRole="button"
        disabled={busy || !name.trim()}
        onPress={() =>
          onSave({
            name: name.trim(),
            description: details.trim(),
            color,
            settings: columnSettingsPayload(column.sourceSettings, category, required, visible),
          })
        }
        style={[
          tailwind.style('mx-5 mt-4 h-12 rounded-xl items-center justify-center'),
          { backgroundColor: name.trim() ? palette.ink : palette.mist },
        ]}>
        <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.canvas }]}>
          {i18n.t(creating ? 'CRM.COLUMN_CREATE' : 'CRM.SAVE')}
        </Text>
      </ScalePressable>
    </ScrollView>
  );
};

const GiaForm = ({
  column,
  isCloud,
  templates,
  busy,
  onSave,
}: {
  column: KanbanColumn;
  isCloud: boolean;
  templates: WhatsAppMessageTemplate[];
  busy: boolean;
  onSave: (draft: GiaDraft) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [draft, setDraft] = useState<GiaDraft>(() => giaDraftFrom(column.sourceSettings));
  const [picking, setPicking] = useState<string | null>(null);
  const templatesReady = approvedTemplates(templates);
  const selected = templatesReady.find(
    template =>
      template.name === draft.whatsappCloud.templateName &&
      template.language === draft.whatsappCloud.templateLanguage,
  );
  const fields = templateFields(selected);
  const canSave = giaCanSave(draft, isCloud, fields) && !busy;

  if (picking) {
    return (
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
        <SheetTitle title={i18n.t('CRM.GIA_VARIABLE', { variable: picking })} />
        {GIA_SOURCES.map(source => (
          <SheetRow
            key={source}
            label={i18n.t(SOURCE_KEY[source])}
            selected={draft.whatsappCloud.parameterMappings[picking]?.source === source}
            onPress={() => {
              setDraft(current => ({
                ...current,
                whatsappCloud: {
                  ...current.whatsappCloud,
                  parameterMappings: {
                    ...current.whatsappCloud.parameterMappings,
                    [picking]: {
                      ...current.whatsappCloud.parameterMappings[picking],
                      source,
                    },
                  },
                },
              }));
              setPicking(null);
            }}
          />
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
      <SheetTitle title={i18n.t('CRM.COLUMN_GIA')} body={column.name} />
      <View style={tailwind.style('px-5 mb-3 flex-row items-center')}>
        <Text
          style={[
            tailwind.style('flex-1 text-sm font-inter-normal-20 mr-3'),
            { color: palette.ink },
          ]}>
          {i18n.t('CRM.GIA_ENABLED')}
        </Text>
        <Switch
          value={draft.enabled}
          onValueChange={enabled => setDraft(current => ({ ...current, enabled }))}
        />
      </View>
      <Text
        style={[
          tailwind.style('px-5 mb-3 text-xs font-inter-normal-20'),
          { color: palette.muted },
        ]}>
        {i18n.t('CRM.GIA_DESCRIPTION')}
      </Text>
      {isCloud ? (
        <>
          <Text
            style={[
              tailwind.style('px-5 mb-1 text-xs font-inter-medium-24'),
              { color: palette.subtle },
            ]}>
            {i18n.t('CRM.GIA_TEMPLATE')}
          </Text>
          {templatesReady.length === 0 ? (
            <Text
              style={[
                tailwind.style('px-5 mb-3 text-sm font-inter-normal-20'),
                { color: palette.muted },
              ]}>
              {i18n.t('CRM.GIA_NO_TEMPLATES')}
            </Text>
          ) : (
            templatesReady.map(template => {
              const active =
                template.name === draft.whatsappCloud.templateName &&
                template.language === draft.whatsappCloud.templateLanguage;
              return (
                <SheetRow
                  key={`${template.name}-${template.language}`}
                  label={`${template.name} — ${template.language}`}
                  selected={active}
                  onPress={() =>
                    setDraft(current => ({
                      ...current,
                      whatsappCloud: {
                        templateName: template.name,
                        templateLanguage: template.language,
                        parameterMappings: {},
                      },
                    }))
                  }
                />
              );
            })
          )}
          {fields.map(field => (
            <View key={field.mappingKey}>
              <SheetRow
                label={i18n.t('CRM.GIA_VARIABLE', { variable: field.key })}
                hint={
                  draft.whatsappCloud.parameterMappings[field.mappingKey]?.source
                    ? i18n.t(
                        SOURCE_KEY[
                          draft.whatsappCloud.parameterMappings[field.mappingKey]
                            ?.source as (typeof GIA_SOURCES)[number]
                        ] || 'CRM.GIA_SOURCE_LITERAL',
                      )
                    : undefined
                }
                onPress={() => setPicking(field.mappingKey)}
              />
              {draft.whatsappCloud.parameterMappings[field.mappingKey]?.source === 'literal' ? (
                <Field
                  label={i18n.t('CRM.GIA_LITERAL')}
                  value={draft.whatsappCloud.parameterMappings[field.mappingKey]?.value || ''}
                  onChangeText={value =>
                    setDraft(current => ({
                      ...current,
                      whatsappCloud: {
                        ...current.whatsappCloud,
                        parameterMappings: {
                          ...current.whatsappCloud.parameterMappings,
                          [field.mappingKey]: { source: 'literal', value },
                        },
                      },
                    }))
                  }
                />
              ) : null}
            </View>
          ))}
        </>
      ) : (
        <>
          <Field
            label={i18n.t('CRM.GIA_CONFIGURATION')}
            value={draft.configurationSet}
            onChangeText={configurationSet =>
              setDraft(current => ({ ...current, configurationSet }))
            }
          />
          <Field
            label={i18n.t('CRM.GIA_CAMPAIGN')}
            value={draft.campaignName}
            onChangeText={campaignName => setDraft(current => ({ ...current, campaignName }))}
          />
          <Field
            label={i18n.t('CRM.GIA_PRIORITY')}
            value={String(draft.priority)}
            onChangeText={value =>
              setDraft(current => ({ ...current, priority: Number(value.replace(/\D/g, '')) || 0 }))
            }
          />
          <SheetRow
            label={i18n.t('CRM.GIA_DIRECT')}
            selected={draft.otherProvider.messageType === 'direct_message'}
            onPress={() =>
              setDraft(current => ({
                ...current,
                otherProvider: { ...current.otherProvider, messageType: 'direct_message' },
              }))
            }
          />
          <SheetRow
            label={i18n.t('CRM.GIA_SYSTEM')}
            selected={draft.otherProvider.messageType === 'system_with_ai'}
            onPress={() =>
              setDraft(current => ({
                ...current,
                otherProvider: { ...current.otherProvider, messageType: 'system_with_ai' },
              }))
            }
          />
          <Field
            label={i18n.t('CRM.GIA_CONTENT')}
            value={draft.otherProvider.content}
            multiline
            onChangeText={content =>
              setDraft(current => ({
                ...current,
                otherProvider: { ...current.otherProvider, content },
              }))
            }
          />
        </>
      )}
      <ScalePressable
        accessibilityRole="button"
        disabled={!canSave}
        onPress={() => onSave(draft)}
        style={[
          tailwind.style('mx-5 mt-4 h-12 rounded-xl items-center justify-center'),
          { backgroundColor: canSave ? palette.ink : palette.mist },
        ]}>
        <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.canvas }]}>
          {i18n.t('CRM.SAVE')}
        </Text>
      </ScalePressable>
    </ScrollView>
  );
};

export const ColumnTools = ({
  column,
  columnIds,
  mode,
  description,
  isCloud,
  templates,
  restrictProducts,
  busy,
  onEdit,
  onGia,
  onDeleteAsk,
  onCopy,
  onMove,
  onDeactivate,
  onDelete,
  onSave,
  onSaveGia,
  onBack,
}: {
  column: KanbanColumn | null;
  columnIds: number[];
  mode: 'menu' | 'delete' | 'edit' | 'gia' | 'create';
  description: string;
  isCloud: boolean;
  templates: WhatsAppMessageTemplate[];
  restrictProducts: boolean;
  busy: boolean;
  onEdit: () => void;
  onGia: () => void;
  onDeleteAsk: () => void;
  onCopy: () => void;
  onMove: (direction: 'up' | 'down') => void;
  onDeactivate: () => void;
  onDelete: () => void;
  onSave: (column: Record<string, unknown>) => void;
  onSaveGia: (draft: GiaDraft) => void;
  onBack: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();

  if (mode === 'create' && column) {
    return (
      <EditForm
        column={column}
        description=""
        restrictProducts={restrictProducts}
        busy={busy}
        creating
        onSave={onSave}
      />
    );
  }
  if (!column) return null;
  const edge = columnEdge(columnIds, column.id);

  if (mode === 'edit') {
    return (
      <EditForm
        key={column.id}
        column={column}
        description={description}
        restrictProducts={restrictProducts}
        busy={busy}
        onSave={onSave}
      />
    );
  }
  if (mode === 'gia') {
    return (
      <GiaForm
        key={column.id}
        column={column}
        isCloud={isCloud}
        templates={templates}
        busy={busy}
        onSave={onSaveGia}
      />
    );
  }
  if (mode === 'delete') {
    return (
      <View style={tailwind.style('pb-8')}>
        <SheetTitle
          title={i18n.t('CRM.COLUMN_DELETE_TITLE', { name: column.name })}
          body={i18n.t('CRM.COLUMN_DELETE_BODY')}
        />
        <View style={tailwind.style('flex-row px-5 mt-2')}>
          <ScalePressable
            accessibilityRole="button"
            onPress={onBack}
            style={[
              tailwind.style('flex-1 h-12 rounded-xl items-center justify-center mr-2'),
              { backgroundColor: palette.mist },
            ]}>
            <Text
              style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
              {i18n.t('CRM.CANCEL')}
            </Text>
          </ScalePressable>
          <ScalePressable
            testID="crm-column-delete"
            accessibilityRole="button"
            disabled={busy}
            onPress={onDelete}
            style={[
              tailwind.style('flex-1 h-12 rounded-xl items-center justify-center'),
              { backgroundColor: CRM_TONES.error },
            ]}>
            <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: '#FFFFFF' }]}>
              {i18n.t('CRM.COLUMN_DELETE')}
            </Text>
          </ScalePressable>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={tailwind.style('pb-8')}>
      <SheetTitle title={column.name} />
      <SheetRow
        testID="crm-column-id"
        label={i18n.t('CRM.STAGE_ID', { id: column.id })}
        onPress={onCopy}
      />
      <SheetRow label={i18n.t('CRM.COLUMN_EDIT')} onPress={onEdit} />
      <SheetRow label={i18n.t('CRM.COLUMN_GIA')} onPress={onGia} />
      {edge.isFirst ? null : (
        <SheetRow label={i18n.t('CRM.COLUMN_MOVE_LEFT')} onPress={() => onMove('up')} />
      )}
      {edge.isLast ? null : (
        <SheetRow label={i18n.t('CRM.COLUMN_MOVE_RIGHT')} onPress={() => onMove('down')} />
      )}
      <SheetRow label={i18n.t('CRM.COLUMN_DEACTIVATE')} onPress={onDeactivate} />
      <SheetRow label={i18n.t('CRM.COLUMN_DELETE')} destructive onPress={onDeleteAsk} />
    </ScrollView>
  );
};
