import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SideToolbarButton } from '@/components-next/side-toolbar';
import { useSideToolbar } from '@/context';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { ChevronLeft } from '@/svg-icons';
import { useSideTabBarLayout, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import { AppointmentReminderCard } from './components/AppointmentReminderCard';
import { CrmCircleButton } from './components/CrmCircleButton';
import { ScheduleDateFields } from './components/ScheduleDateFields';
import { ScheduleStatusBadge } from './components/ScheduleRecordCard';
import { ChevronRightIcon } from './components/crmIcons';
import { CRM_TONES, CrmButton, CrmMessage, CrmSpinner } from './components/crmUi';
import {
  cancelAppointment,
  fetchAppointment,
  fetchOpportunity,
  updateAppointment,
} from './crmService';
import { cloudTemplates } from './opportunityModel';
import type { AppointmentReminderDraft, CrmOpportunity, ScheduleAppointment } from './crmTypes';
import {
  appointmentCanEdit,
  appointmentDraftIssue,
  deviceTimeZone,
  emptyReminder,
  reminderWindowIssue,
  scheduleCanEdit,
} from './scheduleModule';

type Props = NativeStackScreenProps<CrmStackParamList, 'Appointment'>;

const LINK = '#14633B';

const toDraft = (appointment: ScheduleAppointment): AppointmentReminderDraft[] =>
  appointment.reminders.map(reminder => ({
    key: String(reminder.id),
    id: reminder.id,
    status: reminder.status,
    minutesBefore: reminder.minutesBefore || 60,
    privateNote: reminder.privateNote,
    customerMessage: reminder.customerMessage,
    templateParams: reminder.templateParams,
    reopenConversation: reminder.reopenConversation,
    conversationDisplayId: reminder.conversationDisplayId,
    scheduledAt: reminder.scheduledAt,
  }));

const AppointmentScreen = ({ navigation, route }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const locale = i18n.locale.replace('_', '-');
  const [appointment, setAppointment] = useState<ScheduleAppointment | null>(null);
  const [opportunity, setOpportunity] = useState<CrmOpportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState(() => new Date());
  const [endsAt, setEndsAt] = useState(() => new Date());
  const [reminders, setReminders] = useState<AppointmentReminderDraft[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showDescription, setShowDescription] = useState(false);
  const [busy, setBusy] = useState(false);
  const now = new Date();
  const inbox = useAppSelector(state =>
    selectInboxById(state, opportunity?.inboxId || appointment?.opportunity.inboxId || -1),
  );
  const templates = cloudTemplates(inbox?.messageTemplates, inbox?.hiddenMessageTemplateIds);
  const conversations = opportunity?.conversations ?? [];
  const primaryConversation = conversations.find(item => item.primary) ?? conversations[0] ?? null;

  const goBack = useCallback(() => navigation.goBack(), [navigation]);
  const backItem = useMemo(
    () => (
      <SideToolbarButton
        icon={<ChevronLeft stroke={palette.ink} strokeWidth={2} />}
        onPress={goBack}
        accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
      />
    ),
    [goBack, palette.ink],
  );
  const isSide = useSideToolbar(backItem);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [next, lead] = await Promise.all([
          fetchAppointment(route.params.opportunityId, route.params.appointmentId),
          fetchOpportunity(route.params.opportunityId),
        ]);
        if (cancelled) return;
        setAppointment(next);
        setOpportunity(lead);
        setName(next.name);
        setDescription(next.description);
        setStartsAt(new Date(next.startsAt));
        setEndsAt(new Date(next.endsAt || next.startsAt));
        setReminders(toDraft(next));
        setError('');
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : i18n.t('CRM.APPOINTMENT_LOAD_ERROR'),
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [route.params.appointmentId, route.params.opportunityId]);

  const editable = appointment ? appointmentCanEdit(appointment.status) : false;
  const issue = appointmentDraftIssue({
    name,
    startsAt,
    endsAt,
    reminders,
    now,
    creating: false,
    conversations: conversations.length,
  });
  const windowIssue = reminders
    .map(reminder => {
      const conversation =
        conversations.find(item => item.displayId === reminder.conversationDisplayId) ??
        primaryConversation;
      return reminderWindowIssue({
        reminder,
        startsAt,
        whatsappCloud: conversation?.whatsappCloud === true || inbox?.provider === 'whatsapp_cloud',
        windowExpiresAt: conversation?.windowExpiresAt ?? null,
        now,
      });
    })
    .find(Boolean);

  const save = async () => {
    if (!appointment || !editable || busy || issue || windowIssue) return;
    setBusy(true);
    try {
      await updateAppointment(appointment.opportunityId, appointment.id, {
        name,
        description,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        reminders: reminders
          .filter(reminder => scheduleCanEdit(reminder.status))
          .map(reminder => ({
            id: reminder.id || undefined,
            conversationId: reminder.conversationDisplayId || undefined,
            minutesBefore: reminder.minutesBefore,
            privateNote: reminder.privateNote,
            customerMessage: reminder.customerMessage,
            templateParams: reminder.templateParams,
            reopenConversation: reminder.reopenConversation,
          })),
      });
      showToast({ message: i18n.t('CRM.APPOINTMENT_SAVE_SUCCESS') });
      navigation.goBack();
    } catch (saveError) {
      showToast({
        message:
          saveError instanceof Error ? saveError.message : i18n.t('CRM.APPOINTMENT_SAVE_ERROR'),
      });
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    if (!appointment) return;
    Alert.alert(i18n.t('CRM.APPOINTMENT_CANCEL'), i18n.t('CRM.APPOINTMENT_CANCEL_CONFIRM'), [
      { text: i18n.t('CRM.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CRM.APPOINTMENT_CANCEL'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await cancelAppointment(appointment.opportunityId, appointment.id);
              showToast({ message: i18n.t('CRM.APPOINTMENT_CANCEL_SUCCESS') });
              navigation.goBack();
            } catch (cancelError) {
              showToast({
                message:
                  cancelError instanceof Error
                    ? cancelError.message
                    : i18n.t('CRM.APPOINTMENT_SAVE_ERROR'),
              });
            } finally {
              setBusy(false);
            }
          })();
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View
        style={[
          tailwind.style('flex-1'),
          { backgroundColor: palette.canvas, paddingTop: insets.top },
        ]}>
        <CrmSpinner />
      </View>
    );
  }

  if (!appointment) {
    return (
      <View
        style={[
          tailwind.style('flex-1'),
          { backgroundColor: palette.canvas, paddingTop: insets.top },
        ]}>
        <CrmMessage
          title={error || i18n.t('CRM.APPOINTMENT_LOAD_ERROR')}
          action={i18n.t('CRM.RETRY')}
          onAction={goBack}
        />
      </View>
    );
  }

  const contact = opportunity?.name || appointment.opportunity.contactName || i18n.t('CRM.NO_NAME');

  return (
    <View
      testID="crm-appointment-screen"
      style={[
        tailwind.style('flex-1'),
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + (sideTabBar?.contentTopPadding ?? 0),
        },
      ]}>
      <View style={tailwind.style('flex-row items-center px-4 h-12')}>
        {isSide ? null : (
          <CrmCircleButton
            label={i18n.t('CONVERSATION.HEADER.BACK')}
            onPress={goBack}
            icon={
              <View style={{ width: 20, height: 20 }}>
                <ChevronLeft stroke={palette.ink} strokeWidth={2} />
              </View>
            }
          />
        )}
        <Text
          style={[
            tailwind.style('flex-1 text-lg font-inter-semibold-20'),
            { color: palette.ink, marginLeft: isSide ? 0 : 12 },
          ]}>
          {i18n.t('CRM.APPOINTMENT_SINGULAR')}
        </Text>
        <ScheduleStatusBadge record={appointment} now={now} />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: tabBarHeight + 120 }}
        keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() =>
            navigation.navigate('Opportunity', { opportunityId: appointment.opportunityId })
          }
          style={tailwind.style('flex-row items-center mt-1 mb-3')}>
          <Text style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: LINK }]}>
            {contact}
          </Text>
          <ChevronRightIcon color={LINK} size={14} />
        </Pressable>
        <View
          style={[
            tailwind.style('px-3.5 py-2.5'),
            { borderRadius: 14, backgroundColor: palette.isDark ? palette.field : '#F6F6F8' },
          ]}>
          <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
            {i18n.t('CRM.APPOINTMENT_TITLE')}
          </Text>
          <TextInput
            testID="crm-appointment-name"
            value={name}
            editable={editable}
            onChangeText={setName}
            style={[tailwind.style('text-base mt-0.5 p-0'), { color: palette.ink }]}
          />
        </View>
        <View style={tailwind.style('mt-2.5')}>
          <ScheduleDateFields
            label={i18n.t('CRM.APPOINTMENT_START')}
            value={startsAt}
            disabled={!editable}
            locale={locale}
            onChange={next => {
              const delta = endsAt.getTime() - startsAt.getTime();
              setStartsAt(next);
              setEndsAt(new Date(next.getTime() + Math.max(delta, 0)));
            }}
          />
        </View>
        <View style={tailwind.style('mt-2.5')}>
          <ScheduleDateFields
            label={i18n.t('CRM.APPOINTMENT_END')}
            value={endsAt}
            disabled={!editable}
            locale={locale}
            onChange={setEndsAt}
          />
        </View>
        <Text style={[tailwind.style('text-xs mt-1.5 mx-1'), { color: palette.muted }]}>
          {i18n.t('CRM.SCHEDULES_TIMEZONE', { timezone: deviceTimeZone() })}
        </Text>
        <Pressable
          onPress={() => setShowDescription(current => !current)}
          style={[
            tailwind.style('flex-row items-center justify-between mt-3.5 px-3.5'),
            {
              minHeight: 48,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: palette.isDark ? palette.hairline : '#ECECF0',
            },
          ]}>
          <Text
            style={[tailwind.style('text-[15px] font-inter-medium-24'), { color: palette.ink }]}>
            {i18n.t('CRM.APPOINTMENT_DESCRIPTION')}
          </Text>
          <ChevronRightIcon color={palette.muted} size={18} />
        </Pressable>
        {showDescription ? (
          <TextInput
            value={description}
            editable={editable}
            onChangeText={setDescription}
            multiline
            style={[
              tailwind.style('text-base mt-2 px-3.5 py-2.5'),
              {
                minHeight: 84,
                borderRadius: 14,
                backgroundColor: palette.field,
                color: palette.ink,
              },
            ]}
          />
        ) : null}
        <Text
          style={[
            tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-1 uppercase'),
            { color: palette.isDark ? palette.muted : '#444444' },
          ]}>
          {i18n.t('CRM.APPOINTMENT_REMINDERS')}
        </Text>
        <Text style={[tailwind.style('text-[13px] mb-1'), { color: palette.muted }]}>
          {i18n.t('CRM.APPOINTMENT_REMINDERS_HELP')}
        </Text>
        {reminders.map(reminder => (
          <AppointmentReminderCard
            key={reminder.key}
            reminder={reminder}
            startsAt={startsAt}
            name={name}
            now={now}
            locale={locale}
            expanded={expanded === reminder.key}
            disabled={!editable}
            conversations={conversations}
            whatsappCloud={
              primaryConversation?.whatsappCloud === true || inbox?.provider === 'whatsapp_cloud'
            }
            windowExpiresAt={primaryConversation?.windowExpiresAt ?? null}
            templates={templates}
            onToggle={() =>
              setExpanded(current => (current === reminder.key ? null : reminder.key))
            }
            onChange={next =>
              setReminders(current => current.map(item => (item.key === next.key ? next : item)))
            }
            onRemove={() =>
              setReminders(current => current.filter(item => item.key !== reminder.key))
            }
          />
        ))}
        {editable ? (
          <Pressable
            testID="crm-appointment-add-reminder"
            onPress={() => {
              const reminder = emptyReminder(
                `draft-${reminders.length + 1}`,
                primaryConversation?.displayId ?? 0,
              );
              setReminders(current => [...current, reminder]);
              setExpanded(reminder.key);
            }}
            style={[
              tailwind.style('mt-2.5 h-[46px] rounded-[14px] items-center justify-center'),
              { backgroundColor: palette.isDark ? palette.field : '#E6F5EA' },
            ]}>
            <Text style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: LINK }]}>
              {i18n.t('CRM.APPOINTMENT_ADD_REMINDER')}
            </Text>
          </Pressable>
        ) : null}
        {issue === 'name' ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t('CRM.APPOINTMENT_NEED_NAME')}
          </Text>
        ) : null}
        {issue === 'past' ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t('CRM.APPOINTMENT_PAST_REMINDERS')}
          </Text>
        ) : null}
        {issue === 'end' ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t('CRM.APPOINTMENT_INVALID_END')}
          </Text>
        ) : null}
        {issue === 'reminder' ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t('CRM.APPOINTMENT_NEED_REMINDER')}
          </Text>
        ) : null}
        {issue === 'conversation' ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t('CRM.APPOINTMENT_NEED_CONVERSATION')}
          </Text>
        ) : null}
        {windowIssue ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
            {i18n.t(
              windowIssue === 'closed' ? 'CRM.SCHEDULE_WINDOW_CLOSED' : 'CRM.SCHEDULE_WINDOW_LIMIT',
            )}
          </Text>
        ) : null}
        {editable ? (
          <Pressable
            testID="crm-appointment-cancel"
            onPress={cancel}
            style={tailwind.style('mt-2 min-h-[44px] justify-center')}>
            <Text
              style={[
                tailwind.style('text-[15px] font-inter-semibold-20'),
                { color: CRM_TONES.error },
              ]}>
              {i18n.t('CRM.APPOINTMENT_CANCEL')}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <View
        style={[
          tailwind.style('absolute left-0 right-0 flex-row px-4'),
          { bottom: Math.max(insets.bottom, 16), gap: 10 },
        ]}>
        <View style={tailwind.style('flex-1')}>
          <CrmButton tone="secondary" label={i18n.t('CRM.SCHEDULES_CLOSE')} onPress={goBack} />
        </View>
        {editable ? (
          <View style={tailwind.style('flex-1')}>
            <CrmButton
              testID="crm-appointment-save"
              label={i18n.t('CRM.SCHEDULES_SAVE')}
              busy={busy}
              disabled={issue != null || Boolean(windowIssue)}
              onPress={() => void save()}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default AppointmentScreen;
