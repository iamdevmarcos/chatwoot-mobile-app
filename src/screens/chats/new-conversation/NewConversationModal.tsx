import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Icon } from '@/components-next/common/icon';
import i18n from '@/i18n';
import { useAppSelector } from '@/hooks';
import { PlusGlyph, SearchGlyph } from '@/screens/auth/login-preview/glyphs';
import { LiquidGlass, liquidGlassEnabled } from '@/screens/auth/login-preview/LiquidGlass';
import { useChatsPalette, type ChatsPalette } from '@/screens/chats/chatsPalette';
import WhatsAppTemplateForm from '@/screens/chat-screen/components/whatsapp-templates/WhatsAppTemplateForm';
import WhatsAppTemplateItem from '@/screens/chat-screen/components/whatsapp-templates/WhatsAppTemplateItem';
import TemplateSearchBar from '@/screens/chat-screen/components/whatsapp-templates/TemplateSearchBar';
import { NewChatIcon } from '@/svg-icons';
import { selectCurrentUserAccount, selectUserId } from '@/store/auth/authSelectors';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import type { NormalizedTemplate } from '@/types';
import { filterTemplatesByQuery } from '@/utils/messageTemplateUtils';
import { showToast } from '@/utils/toastUtils';

import {
  assignComposeConversation,
  ComposeRequestError,
  createComposeContact,
  createComposeConversation,
  fetchContactableInboxes,
  fetchExistingConversation,
  fetchOpportunityConfiguration,
  searchComposeContacts,
  type ExistingConversation,
} from './newConversationApi';
import {
  MIN_QUERY_LENGTH,
  SEARCH_DEBOUNCE_MS,
  buildConversationBody,
  channelCaptionKey,
  assignmentCopy,
  composeAction,
  composeBlock,
  contactInitials,
  contactPhotoUri,
  inboxLabel,
  isEmailInbox,
  isOfficialWhatsapp,
  isTeamConflict,
  showRestrictedCopy,
  pickStageId,
  shouldOfferNewContact,
  stageLocked,
  templatesForNewConversation,
  type AssignmentCopy,
  type ComposeContact,
  type ComposeTemplate,
  type ContactableInbox,
  type OpportunityConfiguration,
} from './newConversationModel';

const NEON = '#70F250';
const NEON_INK = '#0C0C0C';
const ACTION_SIZE = 36;
const HIT_SLOP = 4;
const AVATAR_SIZE = 40;
const BUTTON_HEIGHT = 48;
const BUTTON_RADIUS = 14;
const FIELD_RADIUS = 12;
const HEADER_SIDE = 44;
const BUTTON_HIT_SLOP = { top: HIT_SLOP, bottom: HIT_SLOP, left: HIT_SLOP, right: HIT_SLOP };

const ERROR_KEYS: Record<string, string> = {
  SEARCH_ERROR: 'NEW_CONVERSATION.SEARCH_ERROR',
  CONTACT_ERROR: 'NEW_CONVERSATION.CONTACT_ERROR',
  CONTACT_INVALID: 'NEW_CONVERSATION.CONTACT_ERROR',
  INBOX_ERROR: 'NEW_CONVERSATION.INBOX_ERROR',
  EXISTING_ERROR: 'NEW_CONVERSATION.EXISTING_ERROR',
  CREATE_FAILED: 'NEW_CONVERSATION.ERROR',
  ASSIGN_ERROR: 'NEW_CONVERSATION.ASSIGN_ERROR',
};

type Step = 'contact' | 'inbox' | 'compose' | 'template';

type NewConversationModalProps = {
  visible: boolean;
  initialContact?: ComposeContact;
  onClose: () => void;
  onCreated: (conversationId: number) => void;
};

function presentError(error: unknown): string {
  const message = error instanceof Error ? error.message : '';
  if (isTeamConflict(message)) return i18n.t('NEW_CONVERSATION.NO_ACCESS');
  const key = ERROR_KEYS[message];
  if (key) return i18n.t(key);
  if (!message) return i18n.t('NEW_CONVERSATION.ERROR');
  return message;
}

function assignmentText(copy: AssignmentCopy | null): string | null {
  if (!copy) return null;
  if (copy.key === 'assigned_team') {
    return i18n.t('NEW_CONVERSATION.ASSIGNED_WITH_TEAM', {
      assigneeName: copy.assigneeName,
      teamName: copy.teamName,
    });
  }
  if (copy.key === 'assigned') {
    return i18n.t('NEW_CONVERSATION.ASSIGNED', { assigneeName: copy.assigneeName });
  }
  if (copy.key === 'team') {
    return i18n.t('NEW_CONVERSATION.TEAM_ONLY', { teamName: copy.teamName });
  }
  return i18n.t('NEW_CONVERSATION.UNASSIGNED');
}

function contactTitle(contact: ComposeContact): string {
  return (
    contact.name || contact.phoneNumber || contact.email || i18n.t('NEW_CONVERSATION.UNTITLED')
  );
}

function Chevron({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.5 6.5L9 12l5.5 5.5"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CloseGlyph({ color }: { color: string }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function NewConversationButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={i18n.t('NEW_CONVERSATION.OPEN')}
      testID="new-conversation"
      hitSlop={BUTTON_HIT_SLOP}
      onPress={onPress}
      style={{
        width: ACTION_SIZE,
        height: ACTION_SIZE,
        borderRadius: ACTION_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: liquidGlassEnabled ? 'transparent' : NEON,
      }}>
      <LiquidGlass radius={ACTION_SIZE / 2} tintColor={NEON} />
      <Icon icon={<NewChatIcon stroke={NEON_INK} strokeWidth={1.8} />} size={21} />
    </Pressable>
  );
}

function ScreenHeader({
  title,
  canGoBack,
  palette,
  onPress,
}: {
  title: string;
  canGoBack: boolean;
  palette: ChatsPalette;
  onPress: () => void;
}) {
  return (
    <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t(canGoBack ? 'NEW_CONVERSATION.BACK' : 'NEW_CONVERSATION.CLOSE')}
        onPress={onPress}
        hitSlop={BUTTON_HIT_SLOP}
        style={{
          width: HEADER_SIDE,
          height: HEADER_SIDE,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {canGoBack ? <Chevron color={palette.ink} /> : <CloseGlyph color={palette.ink} />}
      </Pressable>
      <Text
        numberOfLines={1}
        style={{
          flex: 1,
          textAlign: 'center',
          marginRight: HEADER_SIDE,
          color: palette.ink,
          fontSize: 17,
          fontFamily: 'Inter-600-20',
        }}>
        {title}
      </Text>
    </View>
  );
}

function ErrorBanner({ message, palette }: { message: string; palette: ChatsPalette }) {
  return (
    <View
      style={{
        marginHorizontal: 16,
        marginBottom: 8,
        borderRadius: FIELD_RADIUS,
        backgroundColor: palette.isDark ? '#3A1714' : '#FDECEC',
        paddingHorizontal: 14,
        paddingVertical: 10,
      }}>
      <Text style={{ color: palette.ink, fontSize: 14, fontFamily: 'Inter-420-20' }}>
        {message}
      </Text>
    </View>
  );
}

function Avatar({
  label,
  palette,
  uri,
}: {
  label: string;
  palette: ChatsPalette;
  uri?: string | null;
}) {
  const initials = contactInitials(label);
  return (
    <View
      style={{
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,
        borderRadius: AVATAR_SIZE / 2,
        backgroundColor: palette.mist,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}
          resizeMode="cover"
        />
      ) : (
        <Text style={{ color: palette.ink, fontSize: 14, fontFamily: 'Inter-600-20' }}>
          {initials || '•'}
        </Text>
      )}
    </View>
  );
}

export function NewConversationModal({
  visible,
  initialContact,
  onClose,
  onCreated,
}: NewConversationModalProps) {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const userId = useAppSelector(selectUserId);
  const account = useAppSelector(selectCurrentUserAccount);
  const knownInboxes = useAppSelector(selectAllInboxes);
  const installationUrl = useAppSelector(state => state.settings.installationUrl);
  const isAdmin = account?.role === 'administrator';

  const [step, setStep] = useState<Step>('contact');
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ComposeContact[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedContact, setSelectedContact] = useState<ComposeContact | null>(null);
  const [inboxes, setInboxes] = useState<ContactableInbox[]>([]);
  const [loadingInboxes, setLoadingInboxes] = useState(false);
  const [creatingContact, setCreatingContact] = useState(false);
  const [selectedInbox, setSelectedInbox] = useState<ContactableInbox | null>(null);
  const [existing, setExisting] = useState<ExistingConversation | null>(null);
  const [noAccess, setNoAccess] = useState(false);
  const [conflictNames, setConflictNames] = useState<{
    assigneeName: string | null;
    teamName: string | null;
  }>({ assigneeName: null, teamName: null });
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [opportunity, setOpportunity] = useState<OpportunityConfiguration | null>(null);
  const [createOpportunity, setCreateOpportunity] = useState(true);
  const [stageId, setStageId] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateQuery, setTemplateQuery] = useState('');
  const [pickedTemplate, setPickedTemplate] = useState<NormalizedTemplate | null>(null);

  const searchToken = useRef(0);
  const detailToken = useRef(0);
  const wasVisible = useRef(false);

  const reset = () => {
    searchToken.current += 1;
    detailToken.current += 1;
    setStep('contact');
    setQuery('');
    setContacts([]);
    setSearching(false);
    setSelectedContact(null);
    setInboxes([]);
    setLoadingInboxes(false);
    setCreatingContact(false);
    setSelectedInbox(null);
    setExisting(null);
    setNoAccess(false);
    setConflictNames({ assigneeName: null, teamName: null });
    setLoadingDetails(false);
    setMessage('');
    setSubject('');
    setOpportunity(null);
    setCreateOpportunity(true);
    setStageId(null);
    setSending(false);
    setOpening(false);
    setError(null);
    setTemplateQuery('');
    setPickedTemplate(null);
  };

  useEffect(() => {
    if (!visible || step !== 'contact') return undefined;
    const trimmed = query.trim();
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setContacts([]);
      setSearching(false);
      return undefined;
    }
    const token = searchToken.current + 1;
    searchToken.current = token;
    const timer = setTimeout(() => {
      setSearching(true);
      searchComposeContacts(trimmed)
        .then(found => {
          if (searchToken.current === token) setContacts(found);
        })
        .catch(failure => {
          if (searchToken.current === token) setError(presentError(failure));
        })
        .finally(() => {
          if (searchToken.current === token) setSearching(false);
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, step, visible]);

  const templates = useMemo(
    () => (selectedInbox ? templatesForNewConversation(selectedInbox) : []),
    [selectedInbox],
  );
  const filteredTemplates = useMemo(
    () => filterTemplatesByQuery(templates, templateQuery),
    [templateQuery, templates],
  );
  const offerCreate = shouldOfferNewContact(query, contacts);
  const block =
    selectedContact && selectedInbox
      ? composeBlock({
          contactId: selectedContact.id,
          inbox: selectedInbox,
          assigneeId: userId ?? null,
          message,
          subject,
          template: null,
          existing: existing != null,
          opportunity,
          createOpportunity,
          stageId,
        })
      : 'contact';
  const action = loadingDetails ? 'blocked' : composeAction(block);

  const clearCompose = () => {
    detailToken.current += 1;
    setSelectedInbox(null);
    setExisting(null);
    setNoAccess(false);
    setConflictNames({ assigneeName: null, teamName: null });
    setOpportunity(null);
    setMessage('');
    setSubject('');
    setPickedTemplate(null);
    setTemplateQuery('');
    setError(null);
  };

  const chooseInbox = async (inbox: ContactableInbox, contact: ComposeContact) => {
    const token = detailToken.current + 1;
    detailToken.current = token;
    setSelectedInbox(inbox);
    setExisting(null);
    setNoAccess(false);
    setConflictNames({ assigneeName: null, teamName: null });
    setOpportunity(null);
    setMessage('');
    setSubject('');
    setStep('compose');
    setLoadingDetails(true);
    setError(null);
    try {
      const [found, configuration] = await Promise.all([
        inbox.lockToSingleConversation
          ? fetchExistingConversation(contact.id, inbox.id)
          : Promise.resolve(null),
        fetchOpportunityConfiguration(inbox.id),
      ]);
      if (detailToken.current !== token) return;
      setExisting(found);
      setOpportunity(configuration);
      setCreateOpportunity(true);
      setStageId(
        configuration
          ? pickStageId(configuration.stages, isAdmin, configuration.defaultStageId)
          : null,
      );
    } catch (failure) {
      if (detailToken.current === token) setError(presentError(failure));
    } finally {
      if (detailToken.current === token) setLoadingDetails(false);
    }
  };

  const chooseContact = async (contact: ComposeContact) => {
    setSelectedContact(contact);
    setLoadingInboxes(true);
    setError(null);
    try {
      const found = await fetchContactableInboxes(contact.id, knownInboxes);
      setInboxes(found);
      if (found.length === 1 && found[0] && !found[0].whatsappBlocked) {
        setLoadingInboxes(false);
        await chooseInbox(found[0], contact);
        return;
      }
      setStep('inbox');
    } catch (failure) {
      setError(presentError(failure));
    } finally {
      setLoadingInboxes(false);
    }
  };

  useEffect(() => {
    if (visible && !wasVisible.current) {
      reset();
      if (initialContact) void chooseContact(initialContact);
    }
    wasVisible.current = visible;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const createContact = async () => {
    setCreatingContact(true);
    setError(null);
    try {
      const contact = await createComposeContact(query);
      await chooseContact(contact);
    } catch (failure) {
      setError(presentError(failure));
    } finally {
      setCreatingContact(false);
    }
  };

  const submit = async (template: ComposeTemplate | null) => {
    if (!selectedContact || !selectedInbox || userId == null || sending) return;
    const nextBlock = composeBlock({
      contactId: selectedContact.id,
      inbox: selectedInbox,
      assigneeId: userId,
      message,
      subject,
      template,
      existing: existing != null,
      opportunity,
      createOpportunity,
      stageId,
    });
    if (composeAction(nextBlock) !== 'send') return;
    setSending(true);
    setError(null);
    try {
      const created = await createComposeConversation(
        buildConversationBody({
          contactId: selectedContact.id,
          inbox: selectedInbox,
          assigneeId: userId,
          message,
          subject,
          template,
          opportunity,
          createOpportunity,
          stageId,
        }),
      );
      if (created.assigneeId != null && created.assigneeId !== userId && created.assigneeName) {
        showToast({
          message: i18n.t('NEW_CONVERSATION.CREATED_OTHER', { name: created.assigneeName }),
        });
      } else {
        showToast({ message: i18n.t('NEW_CONVERSATION.CREATED') });
      }
      onCreated(created.id);
    } catch (failure) {
      const message = failure instanceof Error ? failure.message : '';
      if (isTeamConflict(message)) {
        setConflictNames(
          failure instanceof ComposeRequestError
            ? { assigneeName: failure.assigneeName, teamName: failure.teamName }
            : { assigneeName: null, teamName: null },
        );
        setNoAccess(true);
        setError(null);
        setSending(false);
        setStep('compose');
        return;
      }
      setError(presentError(failure));
      setSending(false);
    }
  };

  const openExisting = async () => {
    const restricted = showRestrictedCopy(noAccess, existing?.assigneeId ?? null, userId ?? null);
    if (!existing || opening || restricted) return;
    setOpening(true);
    try {
      if (existing.assigneeId == null && userId != null) {
        try {
          await assignComposeConversation(existing.id, userId);
        } catch (failure) {
          showToast({ message: presentError(failure) });
        }
      }
      onCreated(existing.id);
    } finally {
      setOpening(false);
    }
  };

  const goBack = () => {
    setError(null);
    if (step === 'template' && pickedTemplate) {
      setPickedTemplate(null);
      return;
    }
    if (step === 'template') {
      setStep('compose');
      setTemplateQuery('');
      return;
    }
    if (step === 'compose' && (inboxes.length > 1 || !initialContact)) {
      clearCompose();
      setStep(inboxes.length > 1 ? 'inbox' : 'contact');
      return;
    }
    if (step === 'inbox' && !initialContact) {
      setStep('contact');
      return;
    }
    onClose();
  };

  const headerTitle =
    step === 'inbox'
      ? i18n.t('NEW_CONVERSATION.INBOX_TITLE')
      : step === 'template'
        ? i18n.t('NEW_CONVERSATION.TEMPLATE')
        : i18n.t('NEW_CONVERSATION.TITLE');

  const hintKey =
    block === 'subject'
      ? 'NEW_CONVERSATION.SUBJECT_HINT'
      : block === 'message'
        ? 'NEW_CONVERSATION.MESSAGE_HINT'
        : block === 'stage'
          ? 'NEW_CONVERSATION.STAGE_HINT'
          : block === 'blocked'
            ? 'NEW_CONVERSATION.BLOCKED'
            : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      onRequestClose={goBack}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: palette.canvas }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ flex: 1, paddingTop: Platform.OS === 'ios' ? 8 : insets.top }}>
          <ScreenHeader
            title={headerTitle}
            canGoBack={step !== 'contact'}
            palette={palette}
            onPress={goBack}
          />
          {error ? <ErrorBanner message={error} palette={palette} /> : null}
          {step === 'contact' && initialContact && !error ? (
            <ActivityIndicator color={palette.ink} style={{ marginTop: 32 }} />
          ) : null}
          {step === 'contact' && !initialContact ? (
            <ContactStep
              palette={palette}
              installationUrl={installationUrl}
              query={query}
              contacts={contacts}
              searching={searching || loadingInboxes}
              creating={creatingContact}
              offerCreate={offerCreate}
              onQuery={value => {
                setQuery(value);
                setError(null);
              }}
              onSelect={contact => {
                void chooseContact(contact);
              }}
              onCreate={() => {
                void createContact();
              }}
            />
          ) : null}
          {step === 'inbox' ? (
            <InboxStep
              palette={palette}
              inboxes={inboxes}
              onSelect={inbox => {
                if (!selectedContact || inbox.whatsappBlocked) return;
                void chooseInbox(inbox, selectedContact);
              }}
            />
          ) : null}
          {step === 'compose' && selectedContact && selectedInbox ? (
            <ComposeStep
              palette={palette}
              bottomInset={Math.max(insets.bottom, 12)}
              contact={selectedContact}
              inbox={selectedInbox}
              loading={loadingDetails}
              existing={existing != null}
              noAccess={showRestrictedCopy(noAccess, existing?.assigneeId ?? null, userId ?? null)}
              assigneeName={existing?.assigneeName ?? conflictNames.assigneeName}
              teamName={existing?.teamName ?? conflictNames.teamName}
              opening={opening}
              sending={sending}
              message={message}
              subject={subject}
              opportunity={opportunity}
              createOpportunity={createOpportunity}
              stageId={stageId}
              isAdmin={isAdmin}
              action={action}
              hint={hintKey ? i18n.t(hintKey) : null}
              onMessage={setMessage}
              onSubject={setSubject}
              onToggleOpportunity={setCreateOpportunity}
              onStage={setStageId}
              onOpen={() => {
                void openExisting();
              }}
              onTemplate={() => {
                setPickedTemplate(null);
                setTemplateQuery('');
                setStep('template');
              }}
              onSend={() => {
                void submit(null);
              }}
            />
          ) : null}
          {step === 'template' ? (
            <TemplateStep
              palette={palette}
              templates={filteredTemplates}
              empty={templates.length === 0}
              query={templateQuery}
              picked={pickedTemplate}
              sending={sending}
              onQuery={setTemplateQuery}
              onPick={setPickedTemplate}
              onBack={() => setPickedTemplate(null)}
              onSend={template => {
                void submit(template);
              }}
            />
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function ContactStep({
  palette,
  installationUrl,
  query,
  contacts,
  searching,
  creating,
  offerCreate,
  onQuery,
  onSelect,
  onCreate,
}: {
  palette: ChatsPalette;
  installationUrl: string | null;
  query: string;
  contacts: ComposeContact[];
  searching: boolean;
  creating: boolean;
  offerCreate: boolean;
  onQuery: (value: string) => void;
  onSelect: (contact: ComposeContact) => void;
  onCreate: () => void;
}) {
  const showHint = query.trim().length < MIN_QUERY_LENGTH;
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          marginHorizontal: 16,
          marginBottom: 8,
          minHeight: 44,
          borderRadius: FIELD_RADIUS,
          backgroundColor: palette.field,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 12,
        }}>
        <SearchGlyph color={palette.muted} />
        <TextInput
          testID="new-conversation-search"
          value={query}
          onChangeText={onQuery}
          placeholder={i18n.t('NEW_CONVERSATION.SEARCH')}
          placeholderTextColor={palette.subtle}
          autoFocus
          autoCorrect={false}
          autoCapitalize="none"
          style={{
            flex: 1,
            marginLeft: 8,
            color: palette.ink,
            fontSize: 16,
            fontFamily: 'Inter-400-20',
            paddingVertical: 10,
          }}
        />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
        {showHint ? (
          <Text
            style={{
              marginHorizontal: 16,
              marginTop: 8,
              color: palette.muted,
              fontSize: 13,
              fontFamily: 'Inter-420-20',
            }}>
            {i18n.t('NEW_CONVERSATION.SEARCH_HINT')}
          </Text>
        ) : null}
        {offerCreate ? (
          <Pressable
            accessibilityRole="button"
            testID="new-conversation-create-contact"
            disabled={creating}
            onPress={onCreate}
            style={({ pressed }) => [
              { backgroundColor: pressed ? palette.pressed : palette.canvas },
            ]}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 10,
              }}>
              <View
                style={{
                  width: AVATAR_SIZE,
                  height: AVATAR_SIZE,
                  borderRadius: AVATAR_SIZE / 2,
                  backgroundColor: NEON,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <PlusGlyph color={NEON_INK} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: palette.ink, fontSize: 16, fontFamily: 'Inter-500-24' }}>
                  {i18n.t('NEW_CONVERSATION.CREATE')}
                </Text>
                <Text style={{ color: palette.muted, fontSize: 13, fontFamily: 'Inter-420-20' }}>
                  {query.trim()}
                </Text>
              </View>
              {creating ? <ActivityIndicator color={palette.ink} /> : null}
            </View>
          </Pressable>
        ) : null}
        {searching ? <ActivityIndicator color={palette.ink} style={{ marginTop: 24 }} /> : null}
        {!searching && !showHint && contacts.length === 0 && !offerCreate ? (
          <Text
            style={{
              marginTop: 24,
              marginHorizontal: 24,
              textAlign: 'center',
              color: palette.muted,
              fontSize: 15,
              fontFamily: 'Inter-420-20',
            }}>
            {i18n.t('NEW_CONVERSATION.EMPTY')}
          </Text>
        ) : null}
        {contacts.map(contact => {
          const title = contactTitle(contact);
          const subtitle = [contact.phoneNumber, contact.email].filter(Boolean).join(' · ');
          return (
            <Pressable
              key={contact.id}
              accessibilityRole="button"
              accessibilityLabel={title}
              onPress={() => onSelect(contact)}
              style={({ pressed }) => [
                { backgroundColor: pressed ? palette.pressed : palette.canvas },
              ]}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                }}>
                <Avatar
                  label={title}
                  palette={palette}
                  uri={contactPhotoUri(contact.thumbnail, installationUrl)}
                />
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text
                    numberOfLines={1}
                    style={{ color: palette.ink, fontSize: 16, fontFamily: 'Inter-500-24' }}>
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text
                      numberOfLines={1}
                      style={{ color: palette.muted, fontSize: 13, fontFamily: 'Inter-420-20' }}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function InboxStep({
  palette,
  inboxes,
  onSelect,
}: {
  palette: ChatsPalette;
  inboxes: ContactableInbox[];
  onSelect: (inbox: ContactableInbox) => void;
}) {
  if (inboxes.length === 0) {
    return (
      <Text
        style={{
          marginTop: 32,
          marginHorizontal: 24,
          textAlign: 'center',
          color: palette.muted,
          fontSize: 15,
          fontFamily: 'Inter-420-20',
        }}>
        {i18n.t('NEW_CONVERSATION.INBOX_EMPTY')}
      </Text>
    );
  }
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      {inboxes.map(inbox => {
        const caption = channelCaptionKey(inbox.channelType);
        return (
          <Pressable
            key={`${inbox.id}-${inbox.sourceId}`}
            accessibilityRole="button"
            accessibilityState={{ disabled: inbox.whatsappBlocked }}
            disabled={inbox.whatsappBlocked}
            onPress={() => onSelect(inbox)}
            style={({ pressed }) => [
              {
                backgroundColor: pressed ? palette.pressed : palette.canvas,
                opacity: inbox.whatsappBlocked ? 0.45 : 1,
              },
            ]}>
            <View style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
              <Text style={{ color: palette.ink, fontSize: 16, fontFamily: 'Inter-500-24' }}>
                {inboxLabel(inbox)}
              </Text>
              <Text
                style={{
                  marginTop: 2,
                  color: palette.muted,
                  fontSize: 13,
                  fontFamily: 'Inter-420-20',
                }}>
                {caption === 'other'
                  ? inbox.channelType
                  : i18n.t(`NEW_CONVERSATION.CHANNEL.${caption.toUpperCase()}`)}
                {inbox.whatsappBlocked ? ` · ${i18n.t('NEW_CONVERSATION.BLOCKED')}` : ''}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function ComposeStep({
  palette,
  bottomInset,
  contact,
  inbox,
  loading,
  existing,
  noAccess,
  assigneeName,
  teamName,
  opening,
  sending,
  message,
  subject,
  opportunity,
  createOpportunity,
  stageId,
  isAdmin,
  action,
  hint,
  onMessage,
  onSubject,
  onToggleOpportunity,
  onStage,
  onOpen,
  onTemplate,
  onSend,
}: {
  palette: ChatsPalette;
  bottomInset: number;
  contact: ComposeContact;
  inbox: ContactableInbox;
  loading: boolean;
  existing: boolean;
  noAccess: boolean;
  assigneeName: string | null;
  teamName: string | null;
  opening: boolean;
  sending: boolean;
  message: string;
  subject: string;
  opportunity: OpportunityConfiguration | null;
  createOpportunity: boolean;
  stageId: number | null;
  isAdmin: boolean;
  action: 'send' | 'template' | 'open' | 'blocked';
  hint: string | null;
  onMessage: (value: string) => void;
  onSubject: (value: string) => void;
  onToggleOpportunity: (value: boolean) => void;
  onStage: (id: number) => void;
  onOpen: () => void;
  onTemplate: () => void;
  onSend: () => void;
}) {
  const title = contactTitle(contact);
  const caption = channelCaptionKey(inbox.channelType);
  const official = isOfficialWhatsapp(inbox);
  const email = isEmailInbox(inbox);
  const showNotice = existing || noAccess;
  const assignment = assignmentText(assignmentCopy(assigneeName, teamName, existing));
  const primaryLabel =
    action === 'open'
      ? i18n.t('NEW_CONVERSATION.OPEN_EXISTING')
      : action === 'template'
        ? i18n.t('NEW_CONVERSATION.TEMPLATE_PICK')
        : i18n.t('NEW_CONVERSATION.SEND');
  const primaryDisabled = action === 'blocked' || sending || opening || loading;
  const onPrimary = action === 'open' ? onOpen : action === 'template' ? onTemplate : onSend;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 16 }}>
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <Text style={{ color: palette.ink, fontSize: 20, fontFamily: 'Inter-600-20' }}>
            {title}
          </Text>
          <Text
            style={{
              marginTop: 4,
              color: palette.muted,
              fontSize: 14,
              fontFamily: 'Inter-420-20',
            }}>
            {caption === 'other'
              ? ''
              : `${i18n.t(`NEW_CONVERSATION.CHANNEL.${caption.toUpperCase()}`)} · `}
            {inboxLabel(inbox)}
          </Text>
        </View>
        {loading ? <ActivityIndicator color={palette.ink} style={{ marginVertical: 16 }} /> : null}
        {showNotice ? (
          <View
            style={{
              marginHorizontal: 16,
              marginBottom: 12,
              borderRadius: FIELD_RADIUS,
              backgroundColor: palette.isDark ? '#3A2E12' : '#FFF6E0',
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
            }}>
            <View style={{ flex: 1, paddingRight: existing && !noAccess ? 12 : 0 }}>
              <Text style={{ color: palette.ink, fontSize: 15, fontFamily: 'Inter-500-24' }}>
                {i18n.t('NEW_CONVERSATION.EXISTING')}
              </Text>
              {assignment ? (
                <Text
                  style={{
                    marginTop: 6,
                    color: palette.muted,
                    fontSize: 14,
                    fontFamily: 'Inter-420-20',
                  }}>
                  {assignment}
                </Text>
              ) : null}
              {noAccess ? (
                <Text
                  style={{
                    marginTop: 6,
                    color: palette.muted,
                    fontSize: 14,
                    fontFamily: 'Inter-420-20',
                  }}>
                  {i18n.t('NEW_CONVERSATION.NO_ACCESS')}
                </Text>
              ) : null}
            </View>
            {existing && !noAccess ? (
              <Pressable
                accessibilityRole="button"
                disabled={opening}
                onPress={onOpen}
                style={{
                  flexShrink: 0,
                  backgroundColor: palette.isDark ? '#5C4A1F' : '#F3D48A',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}>
                {opening ? (
                  <ActivityIndicator color={palette.ink} />
                ) : (
                  <Text style={{ color: palette.ink, fontSize: 13, fontFamily: 'Inter-500-24' }}>
                    {i18n.t(
                      assigneeName
                        ? 'NEW_CONVERSATION.OPEN_EXISTING'
                        : 'NEW_CONVERSATION.OPEN_AND_ASSIGN',
                    )}
                  </Text>
                )}
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {!showNotice && opportunity ? (
          <View
            style={{
              marginHorizontal: 16,
              marginBottom: 12,
              borderRadius: FIELD_RADIUS,
              backgroundColor: palette.isDark ? '#3A2E12' : '#FFF6E0',
              padding: 14,
            }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={{ color: palette.ink, fontSize: 15, fontFamily: 'Inter-500-24' }}>
                  {i18n.t('NEW_CONVERSATION.OPPORTUNITY')}
                </Text>
                <Text
                  style={{
                    marginTop: 2,
                    color: palette.muted,
                    fontSize: 13,
                    fontFamily: 'Inter-420-20',
                  }}>
                  {i18n.t('NEW_CONVERSATION.OPPORTUNITY_BOARD', { board: opportunity.boardName })}
                </Text>
              </View>
              <Switch
                value={createOpportunity}
                onValueChange={onToggleOpportunity}
                trackColor={{ false: palette.line, true: NEON }}
              />
            </View>
            {createOpportunity ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
                {opportunity.stages.map(stage => {
                  const locked = stageLocked(stage, isAdmin);
                  const selected = stage.id === stageId;
                  return (
                    <Pressable
                      key={stage.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: locked }}
                      disabled={locked}
                      onPress={() => onStage(stage.id)}
                      style={{
                        marginRight: 8,
                        marginBottom: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 18,
                        borderWidth: 1,
                        borderColor: selected ? palette.chip : palette.line,
                        backgroundColor: selected ? palette.chip : 'transparent',
                        opacity: locked ? 0.4 : 1,
                      }}>
                      <Text
                        style={{
                          color: selected ? palette.onChip : palette.ink,
                          fontSize: 13,
                          fontFamily: 'Inter-500-24',
                        }}>
                        {stage.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}
        {!showNotice && email ? (
          <Field
            palette={palette}
            label={i18n.t('NEW_CONVERSATION.SUBJECT')}
            value={subject}
            onChangeText={onSubject}
          />
        ) : null}
        {!showNotice && !official ? (
          <Field
            palette={palette}
            label={i18n.t('NEW_CONVERSATION.MESSAGE')}
            value={message}
            onChangeText={onMessage}
            multiline
          />
        ) : null}
        {hint && !showNotice ? (
          <Text
            style={{
              marginHorizontal: 16,
              color: palette.muted,
              fontSize: 13,
              fontFamily: 'Inter-420-20',
            }}>
            {hint}
          </Text>
        ) : null}
      </ScrollView>
      {showNotice ? null : (
        <View style={{ paddingHorizontal: 16, paddingBottom: bottomInset }}>
          <Pressable
            accessibilityRole="button"
            testID="new-conversation-send"
            disabled={primaryDisabled}
            onPress={onPrimary}
            style={{
              height: BUTTON_HEIGHT,
              borderRadius: BUTTON_RADIUS,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: primaryDisabled ? palette.mist : NEON,
            }}>
            {sending || opening ? (
              <ActivityIndicator color={NEON_INK} />
            ) : (
              <Text
                style={{
                  color: primaryDisabled ? palette.subtle : NEON_INK,
                  fontSize: 16,
                  fontFamily: 'Inter-600-20',
                }}>
                {primaryLabel}
              </Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

function Field({
  palette,
  label,
  value,
  onChangeText,
  multiline = false,
}: {
  palette: ChatsPalette;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  multiline?: boolean;
}) {
  return (
    <View style={{ marginHorizontal: 16, marginBottom: 12 }}>
      <Text
        style={{ marginBottom: 6, color: palette.muted, fontSize: 13, fontFamily: 'Inter-500-24' }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor={palette.subtle}
        multiline={multiline}
        style={{
          minHeight: multiline ? 96 : 44,
          borderRadius: FIELD_RADIUS,
          backgroundColor: palette.field,
          color: palette.ink,
          fontSize: 16,
          fontFamily: 'Inter-400-20',
          paddingHorizontal: 12,
          paddingVertical: 10,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
    </View>
  );
}

function TemplateStep({
  palette,
  templates,
  empty,
  query,
  picked,
  sending,
  onQuery,
  onPick,
  onBack,
  onSend,
}: {
  palette: ChatsPalette;
  templates: NormalizedTemplate[];
  empty: boolean;
  query: string;
  picked: NormalizedTemplate | null;
  sending: boolean;
  onQuery: (value: string) => void;
  onPick: (template: NormalizedTemplate) => void;
  onBack: () => void;
  onSend: (template: ComposeTemplate) => void;
}) {
  if (picked) {
    return (
      <View
        style={{ flex: 1, opacity: sending ? 0.6 : 1 }}
        pointerEvents={sending ? 'none' : 'auto'}>
        <WhatsAppTemplateForm template={picked} onBack={onBack} onSend={onSend} />
        {sending ? <ActivityIndicator color={palette.ink} style={{ marginBottom: 16 }} /> : null}
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      {empty ? (
        <Text
          style={{
            marginTop: 32,
            marginHorizontal: 24,
            textAlign: 'center',
            color: palette.muted,
            fontSize: 15,
            fontFamily: 'Inter-420-20',
          }}>
          {i18n.t('NEW_CONVERSATION.TEMPLATE_EMPTY')}
        </Text>
      ) : (
        <>
          <TemplateSearchBar value={query} onChangeText={onQuery} />
          <ScrollView keyboardShouldPersistTaps="handled">
            {templates.length === 0 ? (
              <Text
                style={{
                  marginTop: 24,
                  textAlign: 'center',
                  color: palette.muted,
                  fontSize: 15,
                  fontFamily: 'Inter-420-20',
                }}>
                {i18n.t('CONTENT_TEMPLATE.NO_RESULTS')}
              </Text>
            ) : (
              templates.map((template, index) => (
                <WhatsAppTemplateItem
                  key={`${template.platform}-${template.id}`}
                  template={template}
                  onPress={onPick}
                  isLastItem={index === templates.length - 1}
                />
              ))
            )}
          </ScrollView>
        </>
      )}
    </View>
  );
}
