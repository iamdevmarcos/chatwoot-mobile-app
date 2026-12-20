import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SideToolbarButton } from '@/components-next/side-toolbar';
import { useSideToolbar } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { searchContacts } from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { inboxActions } from '@/store/inbox/inboxActions';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { ChevronLeft } from '@/svg-icons';
import { useSideTabBarLayout, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import { AppointmentReminderCard } from './components/AppointmentReminderCard';
import {
  ContactChoice,
  ContactModeTabs,
  ContactSearchField,
  InsetField,
} from './components/ContactFields';
import { CrmCircleButton } from './components/CrmCircleButton';
import { ScheduleDateFields } from './components/ScheduleDateFields';
import { ChevronDownIcon } from './components/crmIcons';
import { CRM_TONES, CrmButton, CrmMessage } from './components/crmUi';
import {
  contactPhoneForApi,
  contactPhoneInput,
  hasCrmAdminAccess,
  newContactIssue,
} from './crmModel';
import {
  ExistingContactsError,
  OpportunityChoiceError,
  createCalendarAppointment,
  enableInboxCrm,
  fetchSchedules,
} from './crmService';
import { cloudTemplates } from './opportunityModel';
import type { AppointmentReminderDraft, OpportunityChoice, SchedulingInbox } from './crmTypes';
import { cachedScheduleFilters, rememberScheduleFilters } from './scheduleCache';
import {
  APPOINTMENT_DURATION_MS,
  appointmentDraftIssue,
  appointmentStartFromDay,
  defaultAppointmentStart,
  defaultScheduleQuery,
  deviceTimeZone,
  emptyReminder,
  reminderWindowIssue,
  scheduleQueryParams,
} from './scheduleModule';

type Props = NativeStackScreenProps<CrmStackParamList, 'CreateAppointment'>;

const SEARCH_DELAY_MS = 350;
const LINK = '#14633B';
const SOFT = '#444444';

type ContactField = 'name' | 'phone' | 'email';

const inboxReady = (inbox: SchedulingInbox) => inbox.kanbanEnabled && inbox.hasBoard;

const CreateAppointmentScreen = ({ navigation, route }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const locale = i18n.locale.replace('_', '-');
  const dispatch = useAppDispatch();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const [inboxes, setInboxes] = useState(() => cachedScheduleFilters().schedulingInboxes);
  const preferred = inboxes.find(inbox => inbox.id === route.params.inboxId);
  const [inboxId, setInboxId] = useState(
    preferred?.id ?? inboxes.find(inboxReady)?.id ?? inboxes[0]?.id ?? 0,
  );
  const [inboxOpen, setInboxOpen] = useState(false);
  const searchToken = useRef(0);
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [resultCount, setResultCount] = useState<number | null>(null);
  const [selected, setSelected] = useState<ContactRecord | null>(null);
  const [searching, setSearching] = useState(false);
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [focus, setFocus] = useState<ContactField | null>(null);
  const [existing, setExisting] = useState<{ id: number; name: string }[]>([]);
  const [choices, setChoices] = useState<OpportunityChoice[]>([]);
  const [opportunityId, setOpportunityId] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState(() =>
    route.params.startsAt
      ? appointmentStartFromDay(route.params.startsAt, new Date())
      : defaultAppointmentStart(new Date()),
  );
  const [endsAt, setEndsAt] = useState(() => {
    const start = route.params.startsAt
      ? appointmentStartFromDay(route.params.startsAt, new Date())
      : defaultAppointmentStart(new Date());
    return new Date(start.getTime() + APPOINTMENT_DURATION_MS);
  });
  const [reminders, setReminders] = useState<AppointmentReminderDraft[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const now = new Date();
  const inbox = inboxes.find(item => item.id === inboxId);
  const ready = Boolean(inbox && inboxReady(inbox));
  const inboxRecord = useAppSelector(state => selectInboxById(state, inboxId || -1));
  const templates = cloudTemplates(
    inboxRecord?.messageTemplates,
    inboxRecord?.hiddenMessageTemplateIds,
  );
  const whatsappCloud = inboxRecord?.provider === 'whatsapp_cloud';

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
    void dispatch(inboxActions.fetchInboxes());
  }, [dispatch]);

  useEffect(() => {
    if (inboxes.length) return undefined;
    const now = new Date();
    const params = scheduleQueryParams(defaultScheduleQuery(now), now, 1, '1');
    if (!params) return undefined;
    let cancelled = false;
    void fetchSchedules('all', params)
      .then(page => {
        if (cancelled || !page.filters) return;
        rememberScheduleFilters(page.filters);
        setInboxes(page.filters.schedulingInboxes);
        const next =
          page.filters.schedulingInboxes.find(inbox => inbox.id === route.params.inboxId) ??
          page.filters.schedulingInboxes.find(inboxReady) ??
          page.filters.schedulingInboxes[0];
        if (next) setInboxId(next.id);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [inboxes.length, route.params.inboxId]);

  useEffect(() => {
    if (mode !== 'existing') return undefined;
    const term = query.trim();
    if (!term) {
      searchToken.current += 1;
      setContacts([]);
      setResultCount(null);
      setSearching(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      const token = ++searchToken.current;
      setSearching(true);
      void searchContacts(term)
        .then(found => {
          if (token !== searchToken.current) return;
          setContacts(found);
          setResultCount(found.length);
        })
        .catch(() => {
          if (token !== searchToken.current) return;
          showToast({ message: i18n.t('CRM.CONTACT_SEARCH_ERROR') });
        })
        .finally(() => {
          if (token === searchToken.current) setSearching(false);
        });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [mode, query]);

  const contactIssue = mode === 'new' ? newContactIssue({ name: contactName, phone, email }) : null;
  const contactReady = mode === 'existing' ? Boolean(selected) : contactIssue == null;
  const selectedInResults = selected != null && contacts.some(item => item.id === selected.id);
  const clearExisting = () => setExisting([]);
  const choose = (contact: ContactRecord) => {
    Keyboard.dismiss();
    setSelected(current => (current?.id === contact.id ? null : contact));
  };
  const issue = appointmentDraftIssue({
    name,
    startsAt,
    endsAt,
    reminders,
    now,
    creating: true,
  });
  const windowIssue = reminders
    .map(reminder =>
      reminderWindowIssue({
        reminder,
        startsAt,
        whatsappCloud,
        windowExpiresAt: null,
        now,
      }),
    )
    .find(Boolean);
  const blocked = !ready || !contactReady || issue != null || Boolean(windowIssue);

  const enableCrm = async () => {
    if (!inbox || busy) return;
    setBusy(true);
    try {
      await enableInboxCrm(inbox.id, inbox.name, inbox.kanbanEnabled);
      const next = inboxes.map(item =>
        item.id === inbox.id ? { ...item, kanbanEnabled: true, hasBoard: true } : item,
      );
      setInboxes(next);
      rememberScheduleFilters({ ...cachedScheduleFilters(), schedulingInboxes: next });
      void dispatch(inboxActions.fetchInboxes());
      showToast({ message: i18n.t('CRM.APPOINTMENT_CRM_ENABLED', { inbox: inbox.name }) });
    } catch (error) {
      showToast({
        message: error instanceof Error ? error.message : i18n.t('CRM.APPOINTMENT_ENABLE_ERROR'),
      });
    } finally {
      setBusy(false);
    }
  };

  const submit = async (nextOpportunityId = opportunityId, nextContactId = selected?.id) => {
    const hasContact = mode === 'existing' ? Boolean(nextContactId) : contactIssue == null;
    if (busy || !ready || !hasContact || issue != null || windowIssue) return;
    setBusy(true);
    try {
      const created = await createCalendarAppointment({
        inboxId,
        opportunityId: nextOpportunityId || undefined,
        contactId: mode === 'existing' ? nextContactId : undefined,
        contact:
          mode === 'new'
            ? { name: contactName, phone: contactPhoneForApi(phone), email }
            : undefined,
        appointment: {
          name,
          description,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          reminders: reminders.map(reminder => ({
            minutesBefore: reminder.minutesBefore,
            privateNote: reminder.privateNote,
            customerMessage: reminder.customerMessage,
            templateParams: reminder.templateParams,
            reopenConversation: reminder.reopenConversation,
          })),
        },
      });
      showToast({ message: i18n.t('CRM.APPOINTMENT_SAVE_SUCCESS') });
      navigation.replace('Appointment', {
        opportunityId: created.opportunityId,
        appointmentId: created.id,
      });
    } catch (error) {
      if (error instanceof ExistingContactsError) {
        setExisting(error.contacts.map(contact => ({ id: contact.id, name: contact.name })));
      } else if (error instanceof OpportunityChoiceError) {
        setChoices(error.opportunities);
      } else {
        showToast({
          message: error instanceof Error ? error.message : i18n.t('CRM.APPOINTMENT_SAVE_ERROR'),
        });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      testID="crm-create-appointment"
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
          {i18n.t('CRM.SCHEDULES_NEW')}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: tabBarHeight + 96 }}
        keyboardShouldPersistTaps="handled">
        {!inboxes.length ? (
          <CrmMessage title={i18n.t('CRM.APPOINTMENT_NO_INBOXES')} />
        ) : (
          <>
            <Pressable
              testID="crm-appointment-inbox"
              onPress={() => setInboxOpen(current => !current)}
              style={[
                tailwind.style('flex-row items-center px-3.5'),
                {
                  minHeight: 56,
                  borderRadius: 14,
                  backgroundColor: palette.isDark ? palette.field : '#F6F6F8',
                },
              ]}>
              <View style={tailwind.style('flex-1')}>
                <Text style={[tailwind.style('text-xs'), { color: palette.muted }]}>
                  {i18n.t('CRM.SCHEDULES_INBOX')}
                </Text>
                <Text style={[tailwind.style('text-base mt-0.5'), { color: palette.ink }]}>
                  {inbox?.name || i18n.t('CRM.SCHEDULES_ALL')}
                </Text>
              </View>
              <ChevronDownIcon color={palette.muted} size={18} />
            </Pressable>
            {inboxOpen
              ? inboxes.map(item => (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setInboxId(item.id);
                      setInboxOpen(false);
                      setOpportunityId(0);
                      setChoices([]);
                    }}
                    style={tailwind.style('py-2 px-1')}>
                    <Text style={{ color: palette.ink }}>{item.name}</Text>
                  </Pressable>
                ))
              : null}
            {!ready ? (
              <View style={tailwind.style('mt-3')}>
                <Text style={[tailwind.style('text-sm'), { color: palette.muted }]}>
                  {i18n.t('CRM.APPOINTMENT_NO_CRM', { inbox: inbox?.name ?? '' })}
                </Text>
                {isAdmin ? (
                  <View style={tailwind.style('mt-3')}>
                    <CrmButton
                      testID="crm-appointment-enable"
                      label={i18n.t('CRM.APPOINTMENT_ENABLE_CRM')}
                      busy={busy}
                      onPress={() => void enableCrm()}
                    />
                  </View>
                ) : (
                  <Text style={[tailwind.style('text-sm mt-2'), { color: palette.muted }]}>
                    {i18n.t('CRM.APPOINTMENT_ASK_ADMIN')}
                  </Text>
                )}
              </View>
            ) : (
              <>
                <ContactModeTabs
                  mode={mode}
                  onChange={item => {
                    setMode(item);
                    setExisting([]);
                  }}
                />
                <Text
                  style={[
                    tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-2 mx-1 uppercase'),
                    { color: palette.isDark ? palette.muted : SOFT },
                  ]}>
                  {i18n.t('CRM.SECTION_CONTACT')}
                </Text>
                {mode === 'existing' ? (
                  <>
                    <ContactSearchField query={query} searching={searching} onChange={setQuery} />
                    {resultCount != null ? (
                      <Text
                        style={[
                          tailwind.style('text-[13px] font-inter-normal-20 mt-2.5 mb-2 mx-1'),
                          { color: palette.muted },
                        ]}>
                        {resultCount === 0
                          ? i18n.t('CRM.CONTACTS_EMPTY')
                          : i18n.t('CRM.CONTACTS_FOUND', { count: resultCount })}
                      </Text>
                    ) : (
                      <View style={tailwind.style('h-2')} />
                    )}
                    {selected && !selectedInResults ? (
                      <ContactChoice
                        contact={selected}
                        selected
                        onPress={() => setSelected(null)}
                      />
                    ) : null}
                    {contacts.map(contact => (
                      <ContactChoice
                        key={contact.id}
                        contact={contact}
                        selected={selected?.id === contact.id}
                        onPress={() => choose(contact)}
                      />
                    ))}
                  </>
                ) : (
                  <View style={{ gap: 10 }}>
                    <InsetField
                      testID="crm-contact-name"
                      label={`${i18n.t('CRM.NAME')} *`}
                      value={contactName}
                      onChangeText={value => {
                        setContactName(value);
                        clearExisting();
                      }}
                      placeholder={i18n.t('CRM.NAME_PLACEHOLDER')}
                      autoCapitalize="words"
                      textContentType="name"
                      focused={focus === 'name'}
                      onFocus={() => setFocus('name')}
                      onBlur={() => setFocus(current => (current === 'name' ? null : current))}
                    />
                    <InsetField
                      testID="crm-contact-phone"
                      label={`${i18n.t('CRM.PHONE')} *`}
                      value={phone}
                      onChangeText={value => {
                        setPhone(contactPhoneInput(value));
                        clearExisting();
                      }}
                      placeholder={i18n.t('CRM.PHONE_PLACEHOLDER')}
                      keyboardType="phone-pad"
                      textContentType="telephoneNumber"
                      prefix="+55"
                      focused={focus === 'phone'}
                      onFocus={() => setFocus('phone')}
                      onBlur={() => setFocus(current => (current === 'phone' ? null : current))}
                    />
                    <InsetField
                      testID="crm-contact-email"
                      label={i18n.t('CRM.EMAIL')}
                      value={email}
                      onChangeText={value => {
                        setEmail(value);
                        clearExisting();
                      }}
                      placeholder={i18n.t('CRM.OPTIONAL')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      textContentType="emailAddress"
                      focused={focus === 'email'}
                      onFocus={() => setFocus('email')}
                      onBlur={() => setFocus(current => (current === 'email' ? null : current))}
                    />
                    {existing.length ? (
                      <Text style={[tailwind.style('text-sm'), { color: palette.ink }]}>
                        {i18n.t('CRM.EXISTING_FOUND')}
                      </Text>
                    ) : null}
                    {existing.map(contact => (
                      <ContactChoice
                        key={contact.id}
                        contact={contact}
                        selected={false}
                        hint={i18n.t('CRM.USE_EXISTING')}
                        onPress={() => {
                          if (busy) return;
                          setMode('existing');
                          setSelected({
                            id: contact.id,
                            name: contact.name,
                            customAttributes: {},
                            additionalAttributes: {},
                          });
                          setExisting([]);
                          void submit(0, contact.id);
                        }}
                      />
                    ))}
                  </View>
                )}
                {choices.length ? (
                  <View style={tailwind.style('mt-3')}>
                    <Text style={{ color: palette.ink }}>{i18n.t('CRM.APPOINTMENT_CHOOSE')}</Text>
                    {choices.map(choice => (
                      <Pressable
                        key={choice.id}
                        onPress={() => {
                          setOpportunityId(choice.id);
                          setChoices([]);
                          void submit(choice.id);
                        }}
                        style={tailwind.style('py-2')}>
                        <Text style={{ color: LINK }}>
                          {`${choice.title || i18n.t('CRM.UNTITLED')} · ${choice.stage}`}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                <TextInput
                  testID="crm-appointment-create-name"
                  value={name}
                  onChangeText={setName}
                  placeholder={i18n.t('CRM.APPOINTMENT_ADD_TITLE')}
                  placeholderTextColor={palette.subtle}
                  style={[
                    tailwind.style('mt-4 px-3.5 text-base'),
                    {
                      height: 48,
                      borderRadius: 14,
                      backgroundColor: palette.field,
                      color: palette.ink,
                    },
                  ]}
                />
                <View style={tailwind.style('mt-2.5')}>
                  <ScheduleDateFields
                    label={i18n.t('CRM.APPOINTMENT_START')}
                    value={startsAt}
                    locale={locale}
                    onChange={next => {
                      setStartsAt(next);
                      setEndsAt(new Date(next.getTime() + APPOINTMENT_DURATION_MS));
                    }}
                  />
                </View>
                <View style={tailwind.style('mt-2.5')}>
                  <ScheduleDateFields
                    label={i18n.t('CRM.APPOINTMENT_END')}
                    value={endsAt}
                    locale={locale}
                    onChange={setEndsAt}
                  />
                </View>
                <Text style={[tailwind.style('text-xs mt-1.5 mx-1'), { color: palette.muted }]}>
                  {i18n.t('CRM.SCHEDULES_TIMEZONE', { timezone: deviceTimeZone() })}
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder={i18n.t('CRM.APPOINTMENT_DESCRIPTION')}
                  placeholderTextColor={palette.subtle}
                  multiline
                  style={[
                    tailwind.style('mt-3 px-3.5 py-2.5 text-base'),
                    {
                      minHeight: 72,
                      borderRadius: 14,
                      backgroundColor: palette.field,
                      color: palette.ink,
                    },
                  ]}
                />
                <Text
                  style={[
                    tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-1 uppercase'),
                    { color: palette.muted },
                  ]}>
                  {i18n.t('CRM.APPOINTMENT_REMINDERS')}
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
                    disabled={false}
                    whatsappCloud={whatsappCloud}
                    templates={templates}
                    onToggle={() =>
                      setExpanded(current => (current === reminder.key ? null : reminder.key))
                    }
                    onChange={next =>
                      setReminders(current =>
                        current.map(item => (item.key === next.key ? next : item)),
                      )
                    }
                    onRemove={() =>
                      setReminders(current => current.filter(item => item.key !== reminder.key))
                    }
                  />
                ))}
                <Pressable
                  testID="crm-appointment-add-reminder"
                  onPress={() => {
                    const reminder = emptyReminder(`draft-${reminders.length + 1}`);
                    setReminders(current => [...current, reminder]);
                    setExpanded(reminder.key);
                  }}
                  style={[
                    tailwind.style('mt-2.5 h-[46px] rounded-[14px] items-center justify-center'),
                    { backgroundColor: palette.isDark ? palette.field : '#E6F5EA' },
                  ]}>
                  <Text
                    style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: LINK }]}>
                    {i18n.t('CRM.APPOINTMENT_ADD_REMINDER')}
                  </Text>
                </Pressable>
                {!contactReady ? (
                  <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
                    {i18n.t('CRM.APPOINTMENT_NEED_CONTACT')}
                  </Text>
                ) : null}
                {issue === 'name' ? (
                  <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
                    {i18n.t('CRM.APPOINTMENT_NEED_NAME')}
                  </Text>
                ) : null}
                {issue === 'start' ? (
                  <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
                    {i18n.t('CRM.APPOINTMENT_NEED_START')}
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
                {issue === 'past' ? (
                  <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
                    {i18n.t('CRM.APPOINTMENT_PAST_REMINDERS')}
                  </Text>
                ) : null}
                {windowIssue ? (
                  <Text style={[tailwind.style('text-[13px] mt-3'), { color: CRM_TONES.error }]}>
                    {i18n.t(
                      windowIssue === 'closed'
                        ? 'CRM.SCHEDULE_WINDOW_CLOSED'
                        : 'CRM.SCHEDULE_WINDOW_LIMIT',
                    )}
                  </Text>
                ) : null}
              </>
            )}
          </>
        )}
      </ScrollView>
      <View
        style={[
          tailwind.style('absolute left-0 right-0 px-4'),
          { bottom: Math.max(insets.bottom, 16) },
        ]}>
        <CrmButton
          testID="crm-appointment-create"
          label={i18n.t('CRM.SCHEDULES_SAVE')}
          busy={busy}
          disabled={blocked}
          onPress={() => void submit()}
        />
      </View>
    </View>
  );
};

export default CreateAppointmentScreen;
