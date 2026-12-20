import { useTailwind } from '@/theme/useTailwind';
import { StackActions } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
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

import { CrmCircleButton } from './components/CrmCircleButton';
import { ScheduleCustomerFields } from './components/ScheduleCustomerFields';
import { ScheduleDateFields } from './components/ScheduleDateFields';
import { ScheduleStatusBadge } from './components/ScheduleRecordCard';
import { AlertIcon, LockIcon } from './components/crmIcons';
import { CRM_TONES, CrmButton, CrmMessage, CrmSpinner } from './components/crmUi';
import {
  cancelScheduledAction,
  fetchScheduleMessage,
  runScheduledAction,
  updateScheduledAction,
} from './crmService';
import { cloudTemplates, scheduleWindowIssue } from './opportunityModel';
import { cachedScheduleMessage, rememberSchedules } from './scheduleCache';
import { deviceTimeZone, formatScheduleStamp, scheduleCanEdit } from './scheduleModule';
import type { ScheduleMessage } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'ScheduleMessage'>;

const LINK = '#14633B';
const INFO_FILL = '#EEF4FF';
const INFO_INK = '#1F3F8F';
const NOTE_FILL = '#FEF3C7';
const NOTE_INK = '#5A3A00';

const ScheduleMessageScreen = ({ navigation, route }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const locale = i18n.locale.replace('_', '-');
  const cached = cachedScheduleMessage(route.params.actionId);
  const [record, setRecord] = useState<ScheduleMessage | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [loadError, setLoadError] = useState('');
  const editable = record ? scheduleCanEdit(record.status) : false;
  const [when, setWhen] = useState(() => (record ? new Date(record.scheduledAt) : new Date()));
  const [note, setNote] = useState(record?.privateNote ?? '');
  const [message, setMessage] = useState(record?.customerMessage ?? '');
  const [templateParams, setTemplateParams] = useState<Record<string, unknown>>(
    record?.templateParams ?? {},
  );
  const [reopen, setReopen] = useState(record?.reopenConversation ?? true);
  const [busy, setBusy] = useState(false);
  const inbox = useAppSelector(state => selectInboxById(state, record?.inboxId || -1));
  const templates = cloudTemplates(inbox?.messageTemplates, inbox?.hiddenMessageTemplateIds);
  const now = new Date();
  const windowIssue = scheduleWindowIssue({
    whatsappCloud: record?.whatsappCloud === true || inbox?.provider === 'whatsapp_cloud',
    message,
    usesTemplate: typeof templateParams.name === 'string' && Boolean(templateParams.name),
    scheduledAt: when,
    expiresAt: record?.windowExpiresAt ?? null,
    now,
  });

  useEffect(() => {
    if (cached) {
      if (cached.appointmentId) {
        navigation.replace('Appointment', {
          opportunityId: cached.opportunityId,
          appointmentId: cached.appointmentId,
        });
      }
      return undefined;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const next = await fetchScheduleMessage(route.params.opportunityId, route.params.actionId);
        if (cancelled) return;
        if (next.appointmentId) {
          navigation.replace('Appointment', {
            opportunityId: next.opportunityId,
            appointmentId: next.appointmentId,
          });
          return;
        }
        rememberSchedules([next]);
        setRecord(next);
        setWhen(new Date(next.scheduledAt));
        setNote(next.privateNote);
        setMessage(next.customerMessage);
        setTemplateParams(next.templateParams);
        setReopen(next.reopenConversation);
        setLoadError('');
      } catch (error) {
        if (!cancelled) {
          setLoadError(error instanceof Error ? error.message : i18n.t('CRM.SCHEDULES_LOAD_ERROR'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [cached, navigation, route.params.actionId, route.params.opportunityId]);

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

  if (!record) {
    return (
      <View
        style={[
          tailwind.style('flex-1'),
          { backgroundColor: palette.canvas, paddingTop: insets.top },
        ]}>
        <CrmMessage
          title={loadError || i18n.t('CRM.SCHEDULES_LOAD_ERROR')}
          action={i18n.t('CRM.SCHEDULES_CLOSE')}
          onAction={goBack}
        />
      </View>
    );
  }

  const save = async () => {
    if (!editable || busy) return;
    const templateReady =
      typeof templateParams.name === 'string' &&
      Boolean(templateParams.name) &&
      typeof templateParams.language === 'string' &&
      Boolean(templateParams.language);
    if (!note.trim() && !message.trim() && !templateReady) {
      showToast({ message: i18n.t('CRM.SCHEDULES_NEED_CONTENT') });
      return;
    }
    if (windowIssue) {
      showToast({
        message: i18n.t(
          windowIssue === 'closed' ? 'CRM.SCHEDULE_WINDOW_CLOSED' : 'CRM.SCHEDULE_WINDOW_LIMIT',
        ),
      });
      return;
    }
    setBusy(true);
    try {
      await updateScheduledAction(record.opportunityId, record.id, {
        scheduledAt: when.toISOString(),
        privateNote: note,
        customerMessage: message,
        reopenConversation: reopen,
        templateParams,
      });
      showToast({ message: i18n.t('CRM.SCHEDULES_SAVE_SUCCESS') });
      navigation.goBack();
    } catch (error) {
      showToast({
        message: error instanceof Error ? error.message : i18n.t('CRM.SCHEDULE_SAVE_ERROR'),
      });
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    setBusy(true);
    try {
      await runScheduledAction(record.opportunityId, record.id);
      showToast({ message: i18n.t('CRM.SCHEDULE_STARTED') });
      navigation.goBack();
    } catch (error) {
      showToast({
        message: error instanceof Error ? error.message : i18n.t('CRM.SCHEDULE_ERROR'),
      });
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    Alert.alert(i18n.t('CRM.CANCEL_ACTION'), i18n.t('CRM.CANCEL_CONFIRM'), [
      { text: i18n.t('CRM.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CRM.CANCEL_ACTION'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await cancelScheduledAction(record.opportunityId, record.id);
              navigation.goBack();
            } catch (error) {
              showToast({
                message: error instanceof Error ? error.message : i18n.t('CRM.SCHEDULE_ERROR'),
              });
            } finally {
              setBusy(false);
            }
          })();
        },
      },
    ]);
  };

  const audit = [
    record.createdByName ? i18n.t('CRM.SCHEDULES_CREATED_BY', { name: record.createdByName }) : '',
    record.executedAt
      ? i18n.t('CRM.SCHEDULES_EXECUTED_AT', {
          when: formatScheduleStamp(record.executedAt, locale),
        })
      : '',
    record.cancelledAt
      ? i18n.t('CRM.SCHEDULES_CANCELLED_AT', {
          when: formatScheduleStamp(record.cancelledAt, locale),
        })
      : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View
      testID="crm-schedule-message"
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
          {i18n.t('CRM.SCHEDULES_MESSAGE_TITLE')}
        </Text>
        <ScheduleStatusBadge record={record} now={new Date()} />
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: tabBarHeight + 96 }}
        keyboardShouldPersistTaps="handled">
        <View
          style={[
            tailwind.style('mt-1.5 p-3.5'),
            {
              borderRadius: 20,
              borderWidth: 1,
              borderColor: palette.isDark ? palette.hairline : '#ECECF0',
            },
          ]}>
          <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
            {i18n.t('CRM.SCHEDULES_OPPORTUNITY')}
          </Text>
          <Pressable
            onPress={() =>
              navigation.navigate('Opportunity', { opportunityId: record.opportunityId })
            }>
            <Text
              style={[
                tailwind.style('text-lg font-inter-semibold-20 mt-0.5'),
                { color: palette.isDark ? CRM_TONES.neon : LINK },
              ]}>
              {record.opportunity.title.trim() || i18n.t('CRM.UNTITLED')}
            </Text>
          </Pressable>
          <Text
            style={[
              tailwind.style('text-[15px] font-inter-normal-20 mt-px'),
              { color: palette.ink },
            ]}>
            {record.opportunity.contactName || i18n.t('CRM.NO_NAME')}
          </Text>
          <View style={tailwind.style('flex-row mt-3.5')}>
            <View style={tailwind.style('flex-1')}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULES_STAGE')}
              </Text>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20 mt-0.5'),
                  { color: palette.ink },
                ]}>
                {record.opportunity.stageName}
              </Text>
            </View>
            <View style={tailwind.style('flex-1')}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULES_OWNER')}
              </Text>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20 mt-0.5'),
                  { color: palette.ink },
                ]}>
                {record.opportunity.assigneeName || i18n.t('CRM.NO_ASSIGNEE')}
              </Text>
            </View>
          </View>
          <View style={tailwind.style('flex-row mt-3')}>
            <View style={tailwind.style('flex-1')}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULES_INBOX')}
              </Text>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20 mt-0.5'),
                  { color: palette.ink },
                ]}>
                {record.opportunity.inboxName}
              </Text>
            </View>
            <View style={tailwind.style('flex-1')}>
              <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                {i18n.t('CRM.SCHEDULES_BOARD')}
              </Text>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20 mt-0.5'),
                  { color: palette.ink },
                ]}>
                {record.opportunity.boardName}
              </Text>
            </View>
          </View>
        </View>
        <View style={tailwind.style('flex-row mt-3')}>
          <Pressable
            testID="crm-schedule-open-kanban"
            onPress={() =>
              navigation.navigate('Kanban', {
                inboxId: record.opportunity.inboxId,
                inboxName: record.opportunity.inboxName,
                boardId: record.opportunity.boardId,
                stageId: record.opportunity.stageId,
              })
            }
            style={[
              tailwind.style('flex-1 h-12 rounded-full items-center justify-center'),
              {
                borderWidth: 1,
                borderColor: palette.isDark ? palette.hairline : '#D8D8DE',
              },
            ]}>
            <Text style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: LINK }]}>
              {i18n.t('CRM.SCHEDULES_OPEN_KANBAN')}
            </Text>
          </Pressable>
          {record.conversationDisplayId ? (
            <>
              <View style={{ width: 10 }} />
              <Pressable
                testID="crm-schedule-open-chat"
                onPress={() =>
                  navigation.dispatch(
                    StackActions.push('ChatScreen', {
                      conversationId: record.conversationDisplayId,
                    }),
                  )
                }
                style={[
                  tailwind.style('flex-1 h-12 rounded-full items-center justify-center'),
                  {
                    borderWidth: 1,
                    borderColor: palette.isDark ? palette.hairline : '#D8D8DE',
                  },
                ]}>
                <Text
                  style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: LINK }]}>
                  {i18n.t('CRM.SCHEDULES_OPEN_CHAT')}
                </Text>
              </Pressable>
            </>
          ) : null}
        </View>
        {audit ? (
          <Text style={[tailwind.style('text-[13px] mt-3'), { color: palette.muted }]}>
            {audit}
          </Text>
        ) : null}
        {record.failureReason ? (
          <Text style={[tailwind.style('text-[13px] mt-2'), { color: CRM_TONES.error }]}>
            {record.failureReason}
          </Text>
        ) : null}
        {editable ? null : (
          <View
            style={[
              tailwind.style('flex-row items-start mt-2 px-3 py-2.5'),
              { borderRadius: 12, backgroundColor: palette.isDark ? palette.field : INFO_FILL },
            ]}>
            <AlertIcon color={palette.isDark ? palette.ink : INFO_INK} size={16} />
            <Text
              style={[
                tailwind.style('flex-1 ml-2 text-[13px]'),
                { color: palette.isDark ? palette.ink : INFO_INK },
              ]}>
              {i18n.t('CRM.SCHEDULES_READ_ONLY')}
            </Text>
          </View>
        )}
        <Text
          style={[
            tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-2 uppercase'),
            { color: palette.isDark ? palette.muted : '#444444' },
          ]}>
          {i18n.t('CRM.SCHEDULES_WHEN')}
        </Text>
        <ScheduleDateFields
          label={i18n.t('CRM.SCHEDULES_DATE')}
          value={when}
          disabled={!editable}
          locale={locale}
          onChange={setWhen}
        />
        <Text style={[tailwind.style('text-xs mt-1.5 mx-1'), { color: palette.muted }]}>
          {i18n.t('CRM.SCHEDULES_TIMEZONE', { timezone: deviceTimeZone() })}
        </Text>
        <View
          style={[
            tailwind.style('mt-4 px-3.5 py-3'),
            { borderRadius: 16, backgroundColor: palette.isDark ? palette.field : NOTE_FILL },
          ]}>
          <View style={tailwind.style('flex-row items-center')}>
            <LockIcon color={palette.isDark ? palette.ink : NOTE_INK} size={16} />
            <Text
              style={[
                tailwind.style('ml-1.5 text-sm font-inter-semibold-20'),
                { color: palette.isDark ? palette.ink : NOTE_INK },
              ]}>
              {i18n.t('CRM.SCHEDULES_PRIVATE_NOTE')}
            </Text>
          </View>
          <TextInput
            testID="crm-schedule-note"
            value={note}
            editable={editable}
            onChangeText={setNote}
            multiline
            style={[tailwind.style('text-base mt-1.5 p-0'), { color: palette.ink, minHeight: 44 }]}
          />
        </View>
        <Text
          style={[
            tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-2 uppercase'),
            { color: palette.isDark ? palette.muted : '#444444' },
          ]}>
          {i18n.t('CRM.CUSTOMER_MESSAGE')}
        </Text>
        <ScheduleCustomerFields
          whatsappCloud={record.whatsappCloud || inbox?.provider === 'whatsapp_cloud'}
          windowExpiresAt={record.windowExpiresAt}
          templates={templates}
          scheduledAt={when}
          now={now}
          editable={editable}
          customerMessage={message}
          templateParams={templateParams}
          onChange={next => {
            setMessage(next.customerMessage);
            setTemplateParams(next.templateParams);
          }}
        />
        <View style={tailwind.style('flex-row items-center justify-between mt-4 px-1')}>
          <Text
            style={[tailwind.style('text-[15px] font-inter-medium-24'), { color: palette.ink }]}>
            {i18n.t('CRM.SCHEDULES_REOPEN')}
          </Text>
          <Switch
            testID="crm-schedule-reopen"
            value={reopen}
            disabled={!editable}
            onValueChange={setReopen}
          />
        </View>
        {editable ? (
          <View style={tailwind.style('mt-5')}>
            <CrmButton
              testID="crm-schedule-save"
              label={i18n.t('CRM.SCHEDULES_SAVE')}
              busy={busy}
              onPress={() => void save()}
            />
            <View style={tailwind.style('flex-row mt-3')}>
              <View style={tailwind.style('flex-1')}>
                <CrmButton
                  testID="crm-schedule-run"
                  tone="secondary"
                  label={i18n.t('CRM.SCHEDULE_RUN')}
                  busy={busy}
                  onPress={() => void run()}
                />
              </View>
              <View style={{ width: 10 }} />
              <View style={tailwind.style('flex-1')}>
                <CrmButton
                  testID="crm-schedule-cancel"
                  tone="secondary"
                  label={i18n.t('CRM.CANCEL')}
                  onPress={cancel}
                />
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

export default ScheduleMessageScreen;
