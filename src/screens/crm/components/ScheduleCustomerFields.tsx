import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';
import type { NormalizedTemplate } from '@/types/MessageTemplate';

import {
  scheduleTemplateFields,
  scheduleTemplateMessage,
  scheduleTemplateReady,
  scheduledTemplateParams,
  scheduleTemplateValues,
  scheduleWindowIssue,
  whatsappWindowClosed,
  type ScheduleTemplateField,
} from '../opportunityModel';
import { CRM_TONES } from './crmUi';

const templateKeyOf = (template: NormalizedTemplate) => `${template.name}:${template.language}`;

const templateFieldLabel = (field: ScheduleTemplateField) => {
  if (field.kind === 'header') return i18n.t('CRM.SCHEDULE_TEMPLATE_HEADER', { key: field.key });
  if (field.kind === 'media') return i18n.t('CRM.SCHEDULE_TEMPLATE_MEDIA');
  if (field.kind === 'button') {
    return i18n.t('CRM.SCHEDULE_TEMPLATE_BUTTON', { index: field.index + 1, key: field.key });
  }
  return `{{${field.key}}}`;
};

export const ScheduleCustomerFields = ({
  whatsappCloud,
  windowExpiresAt,
  templates,
  scheduledAt,
  now,
  editable,
  customerMessage,
  templateParams,
  onChange,
}: {
  whatsappCloud: boolean;
  windowExpiresAt: string | null;
  templates: NormalizedTemplate[];
  scheduledAt: Date;
  now: Date;
  editable: boolean;
  customerMessage: string;
  templateParams: Record<string, unknown>;
  onChange: (next: { customerMessage: string; templateParams: Record<string, unknown> }) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const savedName = typeof templateParams.name === 'string' ? templateParams.name : '';
  const savedLanguage = typeof templateParams.language === 'string' ? templateParams.language : '';
  const [mode, setMode] = useState<'text' | 'template'>(
    savedName || (whatsappCloud && whatsappWindowClosed(windowExpiresAt, now))
      ? 'template'
      : 'text',
  );
  const [selectedKey, setSelectedKey] = useState(savedName ? `${savedName}:${savedLanguage}` : '');
  const [templateValues, setTemplateValues] = useState<Record<string, string>>({});
  const hydrated = useRef(false);
  const usesTemplate = whatsappCloud && mode === 'template';
  const selected = templates.find(template => templateKeyOf(template) === selectedKey) ?? null;
  const fields = selected ? scheduleTemplateFields(selected) : [];

  useEffect(() => {
    if (hydrated.current || !selected) return;
    hydrated.current = true;
    setTemplateValues(scheduleTemplateValues(selected, templateParams));
  }, [selected, templateParams]);
  const windowIssue = scheduleWindowIssue({
    whatsappCloud,
    message: customerMessage,
    usesTemplate,
    scheduledAt,
    expiresAt: windowExpiresAt,
    now,
  });

  const applyTemplate = (template: NormalizedTemplate, values: Record<string, string>) => {
    const ready = scheduleTemplateReady(template, values);
    onChange({
      customerMessage: ready ? scheduleTemplateMessage(template, values) : '',
      templateParams: ready ? scheduledTemplateParams(template, values) : { name: template.name },
    });
  };

  return (
    <View>
      {whatsappCloud && editable ? (
        <View style={tailwind.style('flex-row mb-2')}>
          <Pressable
            testID="crm-schedule-text"
            disabled={!editable}
            onPress={() => {
              setMode('text');
              onChange({ customerMessage: '', templateParams: {} });
            }}
            style={[
              tailwind.style('mr-1.5 px-2.5 h-8 rounded-full items-center justify-center'),
              { backgroundColor: mode === 'text' ? palette.ink : palette.field },
            ]}>
            <Text style={{ color: mode === 'text' ? palette.canvas : palette.ink, fontSize: 12 }}>
              {i18n.t('CRM.SCHEDULE_MESSAGE_TEXT')}
            </Text>
          </Pressable>
          <Pressable
            testID="crm-schedule-template"
            disabled={!editable}
            onPress={() => {
              setMode('template');
              onChange({ customerMessage: '', templateParams: {} });
            }}
            style={[
              tailwind.style('mr-1.5 px-2.5 h-8 rounded-full items-center justify-center'),
              { backgroundColor: mode === 'template' ? palette.ink : palette.field },
            ]}>
            <Text
              style={{ color: mode === 'template' ? palette.canvas : palette.ink, fontSize: 12 }}>
              {i18n.t('CRM.SCHEDULE_MESSAGE_TEMPLATE')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {usesTemplate ? (
        <View>
          {whatsappWindowClosed(windowExpiresAt, now) ? (
            <Text style={[tailwind.style('text-sm mb-2'), { color: CRM_TONES.error }]}>
              {i18n.t('CRM.SCHEDULE_WINDOW_CLOSED')}
            </Text>
          ) : null}
          {templates.length === 0 ? (
            <Text style={[tailwind.style('text-sm'), { color: palette.muted }]}>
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
                  disabled={!editable}
                  onPress={() => {
                    setSelectedKey(key);
                    setTemplateValues({});
                    applyTemplate(template, {});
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
                  <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                    {template.language}
                  </Text>
                </Pressable>
              );
            })
          )}
          {fields.map(field => (
            <View
              key={field.id}
              style={[
                tailwind.style('px-3.5 py-2.5 mb-2'),
                { borderRadius: 14, backgroundColor: palette.field },
              ]}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {templateFieldLabel(field)}
              </Text>
              <TextInput
                value={templateValues[field.id] ?? ''}
                editable={editable}
                onChangeText={value => {
                  const next = { ...templateValues, [field.id]: value };
                  setTemplateValues(next);
                  if (selected) applyTemplate(selected, next);
                }}
                style={[tailwind.style('text-base mt-0.5 p-0'), { color: palette.ink }]}
              />
            </View>
          ))}
          {customerMessage ? (
            <Text style={[tailwind.style('text-sm mt-1'), { color: palette.ink }]}>
              {customerMessage}
            </Text>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            tailwind.style('px-3.5 py-2.5'),
            {
              borderRadius: 14,
              backgroundColor: palette.isDark ? palette.field : '#F6F6F8',
              opacity: editable ? 1 : 0.6,
            },
          ]}>
          <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
            {i18n.t('CRM.SCHEDULES_MESSAGE')}
          </Text>
          <TextInput
            testID="crm-schedule-customer"
            value={customerMessage}
            editable={editable}
            onChangeText={next => onChange({ customerMessage: next, templateParams: {} })}
            multiline
            style={[tailwind.style('text-base mt-0.5 p-0'), { color: palette.ink, minHeight: 44 }]}
          />
        </View>
      )}
      {windowIssue ? (
        <Text style={[tailwind.style('text-[13px] mt-2'), { color: CRM_TONES.error }]}>
          {i18n.t(
            windowIssue === 'closed' ? 'CRM.SCHEDULE_WINDOW_CLOSED' : 'CRM.SCHEDULE_WINDOW_LIMIT',
          )}
        </Text>
      ) : null}
    </View>
  );
};
