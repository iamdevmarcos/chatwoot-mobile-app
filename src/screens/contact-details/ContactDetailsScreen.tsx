import Clipboard from '@react-native-clipboard/clipboard';
import { StackActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import { Alert, Platform, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { ChatWindowProvider, RefsProvider } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useIsInContactPane, useSplitView } from '@/navigation/split/SplitViewContext';
import ActionBottomSheet from '@/navigation/tabs/ActionBottomSheet';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import { panelErrorText } from '@/screens/chat-screen/side-panels/PanelChrome';
import { deleteContactRecord } from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { NewConversationModal } from '@/screens/chats/new-conversation/NewConversationModal';
import { CrmCircleButton } from '@/screens/crm/components/CrmCircleButton';
import { ChatIcon, ChevronLeftIcon, MoreIcon, NoteIcon } from '@/screens/crm/components/crmIcons';
import { CRM_TONES, CrmSpinner } from '@/screens/crm/components/crmUi';
import { QuickAction } from '@/screens/crm/components/OpportunityParts';
import { selectCurrentUserAccount } from '@/store/auth/authSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { selectInstallationUrl } from '@/store/settings/settingsSelectors';
import { useTailwind } from '@/theme/useTailwind';
import type { CustomAttribute } from '@/types';
import { useSideTabBarLayout } from '@/utils';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import { openEmail } from '@/utils/urlUtils';

import { MailIcon, PhoneIcon } from './components/contactPageIcons';
import {
  AttributeSheet,
  EditContactSheet,
  MergeSheet,
  MoreSheet,
  NoteSheet,
  type ContactDraft,
} from './components/ContactSheets';
import { ContactTabs } from './components/ContactTabs';
import { EmptyRow } from './components/PageRows';
import {
  contactSince,
  contactTabs,
  deleteWarningParts,
  splitConversations,
  type ContactTab as ContactTabId,
} from './contactPageModel';
import { useContactCall } from './hooks/useContactCall';
import { useContactPage } from './hooks/useContactPage';
import { ContactTab } from './tabs/ContactTab';
import { ConversationsTab } from './tabs/ConversationsTab';
import { ServiceTab } from './tabs/ServiceTab';

type ContactDetailsScreenProps = NativeStackScreenProps<
  TabBarExcludedScreenParamList,
  'ContactDetails'
>;

type SheetState =
  | { kind: 'more' | 'edit' | 'note' | 'merge' }
  | { kind: 'attribute'; attribute: CustomAttribute };

const SHEET_MAX_HEIGHT = 0.9;
const HEADER_GAP = 8;
const BOTTOM_GAP = 32;
const BUTTON_ICON_SIZE = 22;

const copyValue = (value: string) => {
  Clipboard.setString(value);
  showToast({ message: i18n.t('SIDE_PANEL.COPIED') });
};

const ContactPage = ({ route, navigation }: ContactDetailsScreenProps) => {
  const { conversationId, contactId: routeContactId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const sideTabBar = useSideTabBarLayout();
  const isInPane = useIsInContactPane();
  const splitView = useSplitView();
  const dispatch = useAppDispatch();

  const conversation =
    useAppSelector(state =>
      conversationId ? selectConversationById(state, conversationId) : undefined,
    ) ?? null;
  const inbox = useAppSelector(state =>
    conversation ? selectInboxById(state, conversation.inboxId) : undefined,
  );
  const account = useAppSelector(selectCurrentUserAccount);
  const installationUrl = useAppSelector(selectInstallationUrl);
  const sender = conversation?.meta?.sender;
  const contactId = routeContactId || sender?.id;
  const page = useContactPage(contactId, sender);
  const { contact } = page;

  const [picked, setPicked] = useState<ContactTabId | null>(null);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [saving, setSaving] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const sheetRef = useRef<SheetRef>(null);
  const afterSheet = useRef<(() => void) | null>(null);

  const tabs = contactTabs(!!conversation);
  const tab = picked && tabs.includes(picked) ? picked : tabs[0];
  const { current, others } = splitConversations(page.conversations, conversation);
  const name = contact?.name || i18n.t('NEW_CONVERSATION.UNTITLED');

  const { call, canCall, callSheet } = useContactCall({
    phoneNumber: contact?.phoneNumber,
    contactId,
    conversation,
    caller: { name, phone: contact?.phoneNumber, avatar: contact?.thumbnail },
  });

  const openSheet = (next: SheetState) => {
    setSheet(next);
    sheetRef.current?.present();
  };

  const closeSheet = (next?: () => void) => {
    afterSheet.current = next ?? null;
    sheetRef.current?.dismiss();
  };

  const onSheetDismiss = () => {
    const next = afterSheet.current;
    afterSheet.current = null;
    setSheet(null);
    next?.();
  };

  const goBack = () => {
    if (isInPane) splitView?.closeSecondary();
    else navigation.goBack();
  };

  const openConversation = (id: number) => {
    if (isInPane && splitView) {
      if (id === conversationId) splitView.closeSecondary();
      else splitView.openConversation(id);
      return;
    }
    const { routes, index } = navigation.getState();
    const previous = routes[index - 1];
    if (
      previous?.name === 'ChatScreen' &&
      (previous.params as { conversationId?: number } | undefined)?.conversationId === id
    ) {
      navigation.goBack();
      return;
    }
    navigation.dispatch(StackActions.push('ChatScreen', { conversationId: id }));
  };

  const save = async (work: () => Promise<void>, failureKey: string, successKey?: string) => {
    setSaving(true);
    try {
      await work();
      closeSheet();
      if (successKey) showToast({ message: i18n.t(successKey) });
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t(failureKey)) });
    } finally {
      setSaving(false);
    }
  };

  const saveContact = (draft: ContactDraft) =>
    save(
      () =>
        page.update({
          name: draft.name.trim(),
          email: draft.email.trim(),
          phone_number: draft.phone.trim(),
          additional_attributes: { company_name: draft.company.trim() },
        }),
      'SIDE_PANEL.CONTACT_SAVE_ERROR',
      'SIDE_PANEL.CONTACT_SAVED',
    );

  const removeNote = (noteId: number) =>
    Alert.alert(i18n.t('CONTACT_PAGE.DELETE_NOTE'), i18n.t('CONTACT_PAGE.DELETE_NOTE_CONFIRM'), [
      { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SIDE_PANEL.DELETE'),
        style: 'destructive',
        onPress: () => void save(() => page.removeNote(noteId), 'SIDE_PANEL.NOTE_DELETE_ERROR'),
      },
    ]);

  const confirmMerge = (other: ContactRecord) =>
    closeSheet(() =>
      Alert.alert(
        i18n.t('CONTACT_PAGE.MERGE'),
        i18n.t('SIDE_PANEL.MERGE_CONFIRM', { name: other.name || '' }),
        [
          { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
          {
            text: i18n.t('SIDE_PANEL.MERGE'),
            onPress: () =>
              void save(
                () => page.mergeWith(other.id),
                'SIDE_PANEL.MERGE_ERROR',
                'SIDE_PANEL.MERGED',
              ),
          },
        ],
      ),
    );

  const leaveDeletedContact = () => {
    if (isInPane && splitView) splitView.closeConversation();
    else navigation.popToTop();
  };

  const confirmDelete = (target: ContactRecord) => {
    const warning = [
      ...deleteWarningParts(target).map(part => i18n.t(part.key, { count: part.count })),
      i18n.t('SIDE_PANEL.DELETE_CONFIRM', { name: target.name || '' }),
    ].join(' ');
    Alert.alert(i18n.t('SIDE_PANEL.DELETE_CONTACT'), warning, [
      { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SIDE_PANEL.DELETE'),
        style: 'destructive',
        onPress: () =>
          void save(async () => {
            await deleteContactRecord(target.id);
            leaveDeletedContact();
          }, 'SIDE_PANEL.CONTACT_DELETE_ERROR'),
      },
    ]);
  };

  const shareConversation = async () => {
    if (!conversation) return;
    const url = `${installationUrl}app/accounts/${conversation.accountId}/conversations/${conversation.id}`;
    try {
      await Share.share({ message: Platform.OS === 'android' ? url : '', url });
    } catch (error) {
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    }
  };

  const toggleBlock = async () => {
    if (!conversation) return;
    const payload = { conversationId: conversation.id };
    try {
      if (conversation.muted) {
        await dispatch(conversationActions.unmuteConversation(payload)).unwrap();
      } else {
        await dispatch(conversationActions.muteConversation(payload)).unwrap();
      }
    } catch (error) {
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    }
  };

  const subline = conversation
    ? [
        inbox?.name,
        i18n.t('CONTACT_PAGE.CONVERSATION_NUMBER', {
          id: conversation.id,
        }),
      ]
        .filter(Boolean)
        .join(' · ')
    : contact?.createdAt
      ? i18n.t('CONTACT_PAGE.SINCE', { date: contactSince(contact.createdAt, i18n.locale) })
      : '';

  const header = (
    <View style={tailwind.style('flex-row items-center justify-between px-4 pb-2')}>
      <CrmCircleButton
        testID="contact-back"
        label={i18n.t('SIDE_PANEL.BACK')}
        icon={<ChevronLeftIcon color={palette.ink} size={BUTTON_ICON_SIZE} />}
        onPress={goBack}
      />
      <Text
        accessibilityRole="header"
        style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
        {i18n.t('CONTACT_PAGE.TITLE')}
      </Text>
      {contact ? (
        <CrmCircleButton
          testID="contact-more"
          label={i18n.t('CONTACT_PAGE.MORE')}
          icon={<MoreIcon color={palette.ink} size={BUTTON_ICON_SIZE} />}
          onPress={() => openSheet({ kind: 'more' })}
        />
      ) : (
        <View style={tailwind.style('w-10')} />
      )}
    </View>
  );

  const edgeStyle = {
    backgroundColor: palette.canvas,
    paddingTop: insets.top + HEADER_GAP + (sideTabBar?.contentTopPadding ?? 0),
    paddingLeft: isInPane ? 0 : insets.left,
    paddingRight: isInPane ? 0 : insets.right,
  };

  if (!contact) {
    return (
      <View style={[tailwind.style('flex-1'), edgeStyle]}>
        {header}
        {page.contactState === 'loading' ? (
          <CrmSpinner />
        ) : (
          <EmptyRow
            text={i18n.t('SIDE_PANEL.CONTACT_LOAD_ERROR')}
            action={i18n.t('CONTACT_PAGE.RETRY')}
            onAction={page.reload}
          />
        )}
      </View>
    );
  }

  return (
    <View style={[tailwind.style('flex-1'), edgeStyle]}>
      {header}
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + BOTTOM_GAP }}>
        <View style={tailwind.style('flex-row items-center px-4 pt-3')}>
          <Avatar
            size="3xl"
            src={contact.thumbnail ? { uri: contact.thumbnail } : undefined}
            name={name}
          />
          <View style={tailwind.style('flex-1 ml-3.5')}>
            <Text
              numberOfLines={2}
              style={[tailwind.style('text-2xl font-inter-semibold-20'), { color: palette.ink }]}>
              {name}
            </Text>
            {subline ? (
              <Text
                numberOfLines={1}
                style={[
                  tailwind.style('text-sm font-inter-normal-20 mt-0.5'),
                  { color: palette.muted },
                ]}>
                {subline}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={tailwind.style('flex-row gap-2 px-4 mt-4')}>
          <QuickAction
            primary
            testID="contact-chat"
            label={i18n.t(conversation ? 'SIDE_PANEL.CONVERSATION' : 'SIDE_PANEL.MESSAGE')}
            icon={<ChatIcon color={CRM_TONES.neonInk} size={BUTTON_ICON_SIZE} />}
            onPress={() =>
              conversation ? openConversation(conversation.id) : setComposeOpen(true)
            }
          />
          <QuickAction
            testID="contact-call"
            label={i18n.t('CONTACT_PAGE.CALL')}
            icon={<PhoneIcon color={palette.ink} />}
            disabled={!canCall}
            onPress={call}
          />
          <QuickAction
            testID="contact-email"
            label={i18n.t('SIDE_PANEL.EMAIL')}
            icon={<MailIcon color={palette.ink} />}
            disabled={!contact.email}
            onPress={() => openEmail({ email: contact.email ?? '' })}
          />
          <QuickAction
            testID="contact-edit"
            label={i18n.t('SIDE_PANEL.EDIT')}
            icon={<NoteIcon color={palette.ink} size={BUTTON_ICON_SIZE} />}
            onPress={() => openSheet({ kind: 'edit' })}
          />
        </View>

        <ContactTabs
          tabs={tabs}
          value={tab}
          conversationCount={
            page.conversationsState === 'ready' ? others.length + (current ? 1 : 0) : undefined
          }
          onChange={setPicked}
        />

        {tab === 'service' && conversation ? (
          <ServiceTab conversation={conversation} onCopy={copyValue} />
        ) : null}
        {tab === 'contact' ? (
          <ContactTab
            contact={contact}
            notes={page.notes}
            notesState={page.notesState}
            onCopy={copyValue}
            onEdit={() => openSheet({ kind: 'edit' })}
            onAttribute={attribute => openSheet({ kind: 'attribute', attribute })}
            onAddNote={() => openSheet({ kind: 'note' })}
            onRemoveNote={removeNote}
            onRetry={page.reload}
          />
        ) : null}
        {tab === 'conversations' ? (
          <ConversationsTab
            current={current}
            others={others}
            state={page.conversationsState}
            onOpen={openConversation}
            onRetry={page.reload}
          />
        ) : null}
      </ScrollView>

      <Sheet ref={sheetRef} maxHeight={SHEET_MAX_HEIGHT} onDismiss={onSheetDismiss}>
        {sheet?.kind === 'more' ? (
          <MoreSheet
            blocked={!!conversation?.muted}
            onMerge={
              account?.role === 'administrator' ? () => setSheet({ kind: 'merge' }) : undefined
            }
            onShare={conversation ? () => closeSheet(() => void shareConversation()) : undefined}
            onToggleBlock={conversation ? () => closeSheet(() => void toggleBlock()) : undefined}
            onDelete={() => closeSheet(() => confirmDelete(contact))}
          />
        ) : null}
        {sheet?.kind === 'edit' ? (
          <EditContactSheet
            busy={saving}
            initial={{
              name: contact.name ?? '',
              email: contact.email ?? '',
              phone: contact.phoneNumber ?? '',
              company: contact.additionalAttributes.companyName ?? '',
            }}
            onSave={draft => void saveContact(draft)}
          />
        ) : null}
        {sheet?.kind === 'note' ? (
          <NoteSheet
            busy={saving}
            onSave={text => void save(() => page.addNote(text), 'SIDE_PANEL.NOTE_SAVE_ERROR')}
          />
        ) : null}
        {sheet?.kind === 'merge' ? (
          <MergeSheet contactId={contact.id} onPick={confirmMerge} />
        ) : null}
        {sheet?.kind === 'attribute' ? (
          <AttributeSheet
            attribute={sheet.attribute}
            values={contact.customAttributes ?? {}}
            busy={saving}
            onSave={value =>
              void save(
                () => page.update({ custom_attributes: { [sheet.attribute.attributeKey]: value } }),
                'SIDE_PANEL.ATTRIBUTE_SAVE_ERROR',
              )
            }
          />
        ) : null}
      </Sheet>
      {callSheet}
      {conversation ? <ActionBottomSheet /> : null}
      {conversation ? null : (
        <NewConversationModal
          visible={composeOpen}
          initialContact={{
            id: contact.id,
            name,
            email: contact.email ?? null,
            phoneNumber: contact.phoneNumber ?? null,
            thumbnail: contact.thumbnail ?? null,
          }}
          onClose={() => setComposeOpen(false)}
          onCreated={id => {
            setComposeOpen(false);
            openConversation(id);
          }}
        />
      )}
    </View>
  );
};

const ContactDetailsScreen = (props: ContactDetailsScreenProps) => (
  <RefsProvider>
    <ChatWindowProvider conversationId={props.route.params.conversationId}>
      <ContactPage {...props} />
    </ChatWindowProvider>
  </RefsProvider>
);

export default ContactDetailsScreen;
