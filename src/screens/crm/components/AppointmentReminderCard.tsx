import React, { useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTailwind } from '@/theme/useTailwind';
import type { NormalizedTemplate } from '@/types/MessageTemplate';

import type { AppointmentReminderDraft, OpportunityConversation } from '../crmTypes';
import {
  LEAD_TIME_MINUTES,
  REMINDER_PRESETS,
  formatScheduleStamp,
  leadTimeLabel,
  leadTimeUnit,
  reminderIsPast,
  reminderStamp,
  scheduleCanEdit,
  type LeadTimeUnit,
} from '../scheduleModule';
import { BellIcon, ChevronDownIcon, ChevronRightIcon, TrashIcon } from './crmIcons';
import { CRM_TONES } from './crmUi';
import { ScheduleCustomerFields } from './ScheduleCustomerFields';

const leadLabel = (minutes: number) => {
  const lead = leadTimeLabel(minutes);
  if (lead.unit === 'days') return i18n.t('CRM.APPOINTMENT_LEAD_DAYS', { count: lead.count });
  if (lead.unit === 'hours') return i18n.t('CRM.APPOINTMENT_LEAD_HOURS', { count: lead.count });
  return i18n.t('CRM.APPOINTMENT_LEAD_MINUTES', { count: lead.count });
};

const deliveryLabel = (reminder: AppointmentReminderDraft) => {
  const customer = Boolean(reminder.customerMessage.trim() || reminder.templateParams.name);
  const note = Boolean(reminder.privateNote.trim());
  if (customer && note) return i18n.t('CRM.APPOINTMENT_BOTH');
  if (note) return i18n.t('CRM.APPOINTMENT_PRIVATE');
  return i18n.t('CRM.APPOINTMENT_CUSTOMER');
};

const initialDelivery = (reminder: AppointmentReminderDraft) => {
  if (!reminder.privateNote) return 'customer' as const;
  return reminder.customerMessage || reminder.templateParams.name ? 'both' : 'private';
};

export const AppointmentReminderCard = ({
  reminder,
  startsAt,
  name,
  now,
  locale,
  expanded,
  disabled,
  conversations = [],
  whatsappCloud = false,
  windowExpiresAt = null,
  templates = [],
  onToggle,
  onChange,
  onRemove,
}: {
  reminder: AppointmentReminderDraft;
  startsAt: Date;
  name: string;
  now: Date;
  locale: string;
  expanded: boolean;
  disabled: boolean;
  conversations?: OpportunityConversation[];
  whatsappCloud?: boolean;
  windowExpiresAt?: string | null;
  templates?: NormalizedTemplate[];
  onToggle: () => void;
  onChange: (next: AppointmentReminderDraft) => void;
  onRemove: () => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const editable = !disabled && scheduleCanEdit(reminder.status);
  const when = reminderStamp(reminder, startsAt);
  const past =
    reminder.status === 'pending' && reminderIsPast(startsAt, reminder.minutesBefore, now);
  const [delivery, setDelivery] = useState<'customer' | 'private' | 'both'>(() =>
    initialDelivery(reminder),
  );
  const [custom, setCustom] = useState(
    () => !REMINDER_PRESETS.includes(reminder.minutesBefore as (typeof REMINDER_PRESETS)[number]),
  );
  const [customUnit, setCustomUnit] = useState<LeadTimeUnit>(() =>
    leadTimeUnit(reminder.minutesBefore || 60),
  );
  const [customValue, setCustomValue] = useState(() =>
    String(
      (reminder.minutesBefore || 60) /
        LEAD_TIME_MINUTES[leadTimeUnit(reminder.minutesBefore || 60)],
    ),
  );
  const conversation =
    conversations.find(item => item.displayId === reminder.conversationDisplayId) ?? null;
  const cloud = conversation?.whatsappCloud ?? whatsappCloud;
  const expires = conversation?.windowExpiresAt ?? windowExpiresAt;
  const stamp = formatScheduleStamp(when.toISOString(), locale);
  const dateLabel = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'long',
  }).format(startsAt);
  const showConversation =
    conversations.length > 1 || (conversations.length === 1 && !reminder.conversationDisplayId);

  const applyCustom = (value: string, unit: LeadTimeUnit) => {
    const amount = Number(value);
    onChange({
      ...reminder,
      minutesBefore: Number.isInteger(amount) && amount > 0 ? amount * LEAD_TIME_MINUTES[unit] : 0,
    });
  };

  const changeDelivery = (option: 'customer' | 'private' | 'both') => {
    setDelivery(option);
    onChange({
      ...reminder,
      privateNote: option === 'customer' ? '' : reminder.privateNote,
      customerMessage: option === 'private' ? '' : reminder.customerMessage,
      templateParams: option === 'private' ? {} : reminder.templateParams,
    });
  };

  const applySuggestion = (kind: 'confirm' | 'remind' | 'prepare') => {
    const values = { name: name || i18n.t('CRM.APPOINTMENT_SINGULAR'), date: dateLabel };
    onChange({
      ...reminder,
      customerMessage:
        delivery === 'private'
          ? reminder.customerMessage
          : i18n.t(`CRM.APPOINTMENT_${kind.toUpperCase()}_TEXT`, values),
      privateNote:
        delivery === 'customer'
          ? reminder.privateNote
          : i18n.t(`CRM.APPOINTMENT_${kind.toUpperCase()}_NOTE`, values),
    });
  };

  return (
    <View
      testID="crm-appointment-reminder"
      style={[
        tailwind.style('mt-2.5'),
        {
          borderRadius: 16,
          borderWidth: 1,
          borderColor: palette.isDark ? palette.hairline : '#ECECF0',
        },
      ]}>
      <Pressable
        accessibilityRole="button"
        onPress={onToggle}
        style={tailwind.style('flex-row items-center px-3.5 py-3')}>
        {expanded ? (
          <ChevronDownIcon color={palette.muted} size={18} />
        ) : (
          <ChevronRightIcon color={palette.muted} size={18} />
        )}
        <View style={tailwind.style('ml-2')}>
          <BellIcon color={palette.muted} size={18} />
        </View>
        <View style={tailwind.style('flex-1 ml-2')}>
          <Text style={[tailwind.style('text-sm font-inter-semibold-20'), { color: palette.ink }]}>
            {`${leadLabel(reminder.minutesBefore)} · ${deliveryLabel(reminder)}`}
          </Text>
          <Text
            style={[
              tailwind.style('text-[13px] mt-0.5'),
              { color: past ? CRM_TONES.error : palette.muted },
            ]}>
            {past ? `${stamp} · ${i18n.t('CRM.APPOINTMENT_PAST')}` : stamp}
          </Text>
        </View>
        {editable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.APPOINTMENT_REMOVE_REMINDER')}
            onPress={onRemove}
            hitSlop={8}>
            <TrashIcon color={CRM_TONES.error} size={18} />
          </Pressable>
        ) : null}
      </Pressable>
      {expanded ? (
        <View style={tailwind.style('px-3.5 pb-3.5')}>
          <Text style={[tailwind.style('text-xs mb-1'), { color: palette.muted }]}>
            {i18n.t('CRM.APPOINTMENT_LEAD')}
          </Text>
          <View style={tailwind.style('flex-row flex-wrap')}>
            {REMINDER_PRESETS.map(minutes => (
              <Pressable
                key={minutes}
                disabled={!editable}
                onPress={() => {
                  setCustom(false);
                  onChange({ ...reminder, minutesBefore: minutes });
                }}
                style={[
                  tailwind.style(
                    'mr-1.5 mb-1.5 px-2.5 h-8 rounded-full items-center justify-center',
                  ),
                  {
                    backgroundColor:
                      !custom && reminder.minutesBefore === minutes ? palette.ink : palette.field,
                  },
                ]}>
                <Text
                  style={{
                    color:
                      !custom && reminder.minutesBefore === minutes ? palette.canvas : palette.ink,
                    fontSize: 12,
                  }}>
                  {leadLabel(minutes)}
                </Text>
              </Pressable>
            ))}
            <Pressable
              disabled={!editable}
              onPress={() => {
                setCustom(true);
                applyCustom(customValue, customUnit);
              }}
              style={[
                tailwind.style('mr-1.5 mb-1.5 px-2.5 h-8 rounded-full items-center justify-center'),
                { backgroundColor: custom ? palette.ink : palette.field },
              ]}>
              <Text style={{ color: custom ? palette.canvas : palette.ink, fontSize: 12 }}>
                {i18n.t('CRM.APPOINTMENT_LEAD_CUSTOM')}
              </Text>
            </Pressable>
          </View>
          {custom ? (
            <View style={tailwind.style('flex-row items-center mb-2')}>
              <TextInput
                testID="crm-appointment-lead-custom"
                value={customValue}
                editable={editable}
                keyboardType="number-pad"
                onChangeText={value => {
                  setCustomValue(value);
                  applyCustom(value, customUnit);
                }}
                style={[
                  tailwind.style('px-3 text-base mr-2'),
                  {
                    width: 72,
                    height: 40,
                    borderRadius: 12,
                    backgroundColor: palette.field,
                    color: palette.ink,
                  },
                ]}
              />
              {(['minutes', 'hours', 'days'] as const).map(unit => (
                <Pressable
                  key={unit}
                  disabled={!editable}
                  onPress={() => {
                    setCustomUnit(unit);
                    applyCustom(customValue, unit);
                  }}
                  style={[
                    tailwind.style('mr-1.5 px-2.5 h-8 rounded-full items-center justify-center'),
                    { backgroundColor: customUnit === unit ? palette.ink : palette.field },
                  ]}>
                  <Text
                    style={{
                      color: customUnit === unit ? palette.canvas : palette.ink,
                      fontSize: 12,
                    }}>
                    {i18n.t(`CRM.APPOINTMENT_UNIT_${unit.toUpperCase()}`)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {showConversation ? (
            <View style={tailwind.style('mb-2')}>
              <Text style={[tailwind.style('text-xs mb-1'), { color: palette.muted }]}>
                {i18n.t('CRM.APPOINTMENT_CONVERSATION_LABEL')}
              </Text>
              {conversations.map(item => (
                <Pressable
                  key={item.id}
                  disabled={!editable || Boolean(reminder.id)}
                  onPress={() => onChange({ ...reminder, conversationDisplayId: item.displayId })}
                  style={tailwind.style('py-2')}>
                  <Text
                    style={{
                      color:
                        reminder.conversationDisplayId === item.displayId
                          ? palette.ink
                          : palette.muted,
                    }}>
                    {i18n.t('CRM.APPOINTMENT_CONVERSATION', { id: item.displayId })}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={tailwind.style('flex-row mt-2')}>
            {(['customer', 'private', 'both'] as const).map(option => (
              <Pressable
                key={option}
                disabled={!editable}
                onPress={() => changeDelivery(option)}
                style={[
                  tailwind.style('mr-1.5 px-2.5 h-8 rounded-full items-center justify-center'),
                  { backgroundColor: delivery === option ? palette.ink : palette.field },
                ]}>
                <Text
                  style={{
                    color: delivery === option ? palette.canvas : palette.ink,
                    fontSize: 12,
                  }}>
                  {option === 'customer'
                    ? i18n.t('CRM.APPOINTMENT_CUSTOMER')
                    : option === 'private'
                      ? i18n.t('CRM.APPOINTMENT_PRIVATE')
                      : i18n.t('CRM.APPOINTMENT_BOTH')}
                </Text>
              </Pressable>
            ))}
          </View>
          {delivery !== 'private' ? (
            <>
              <Text style={[tailwind.style('text-xs mt-3 mb-1.5'), { color: palette.muted }]}>
                {i18n.t('CRM.APPOINTMENT_SUGGESTIONS')}
              </Text>
              <View style={tailwind.style('flex-row flex-wrap')}>
                {(['confirm', 'remind', 'prepare'] as const).map(kind => (
                  <Pressable
                    key={kind}
                    disabled={!editable}
                    onPress={() => applySuggestion(kind)}
                    style={[
                      tailwind.style('mr-2 mb-2 px-3 h-8 rounded-full items-center justify-center'),
                      { backgroundColor: palette.isDark ? palette.field : '#E6F5EA' },
                    ]}>
                    <Text style={{ color: palette.isDark ? palette.ink : '#14633B', fontSize: 13 }}>
                      {i18n.t(`CRM.APPOINTMENT_${kind.toUpperCase()}`)}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <ScheduleCustomerFields
                whatsappCloud={cloud}
                windowExpiresAt={expires}
                templates={templates}
                scheduledAt={when}
                now={now}
                editable={editable}
                customerMessage={reminder.customerMessage}
                templateParams={reminder.templateParams}
                onChange={next => onChange({ ...reminder, ...next })}
              />
            </>
          ) : null}
          {delivery !== 'customer' ? (
            <View
              style={[
                tailwind.style('px-3.5 py-2.5 mt-2'),
                { borderRadius: 14, backgroundColor: palette.field, minHeight: 72 },
              ]}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULES_PRIVATE_NOTE')}
              </Text>
              <TextInput
                value={reminder.privateNote}
                editable={editable}
                onChangeText={privateNote => onChange({ ...reminder, privateNote })}
                multiline
                style={[tailwind.style('text-[15px] mt-1 p-0'), { color: palette.ink }]}
              />
            </View>
          ) : null}
          <View style={tailwind.style('flex-row items-center mt-3')}>
            <Switch
              value={reminder.reopenConversation}
              disabled={!editable}
              onValueChange={reopenConversation => onChange({ ...reminder, reopenConversation })}
            />
            <Text style={[tailwind.style('ml-2 text-sm'), { color: palette.ink }]}>
              {i18n.t('CRM.SCHEDULES_REOPEN')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};
