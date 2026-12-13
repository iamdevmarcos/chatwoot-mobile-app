import { useTailwind } from '@/theme/useTailwind';
import { StackActions, useNavigation } from '@react-navigation/native';
import camelCase from 'camelcase';
import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import Clipboard from '@react-native-clipboard/clipboard';

import { Avatar, Icon } from '@/components-next';
import {
  MacroProvider,
  useMacroContext,
} from '@/screens/chat-screen/components/macros/MacroContext';
import { useChatWindowContext, useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectUser } from '@/store/auth/authSelectors';
import { selectContactConversations } from '@/store/contact/contactConversationSlice';
import { contactConversationActions } from '@/store/contact/contactConversationActions';
import { addContact } from '@/store/contact/contactSlice';
import { getContactCustomAttributes } from '@/store/custom-attribute/customAttributeSlice';
import { conversationParticipantActions } from '@/store/conversation-participant/conversationParticipantActions';
import { selectConversationParticipantsByConversationId } from '@/store/conversation-participant/conversationParticipantSelectors';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectSingleConversation } from '@/store/conversation/conversationSelectedSlice';
import { macroActions } from '@/store/macro/macroActions';
import { selectAllMacros } from '@/store/macro/macroSelectors';
import type { Contact } from '@/types';
import { ChatIcon, MailIcon, PhoneIcon, Trash } from '@/svg-icons';
import { showToast } from '@/utils/toastUtils';

import { ConversationActionsSection } from './ConversationActionsSection';
import { AddParticipantList } from '../conversation-actions/components/AddParticipantList';
import { ConversationMetaInformation } from '../conversation-actions/components/ConversationMetaInformation';
import {
  AccordionCard,
  PanelEmpty,
  PanelHeader,
  PanelSpinner,
  panelErrorText,
} from './PanelChrome';
import {
  createContactNote,
  deleteContactNote,
  deleteContactRecord,
  fetchContactNotes,
  fetchContactRecord,
  mergeContacts,
  searchContacts,
  updateContactRecord,
} from './sidePanelApi';
import { contactLocationLabel, formatStamp, hasContactValue } from './sidePanelLogic';
import type { ContactNote, ContactRecord } from './sidePanelTypes';

type ContactSidePanelProps = { onClose: () => void };

const copyValue = (value: string) => {
  Clipboard.setString(value);
  showToast({ message: i18n.t('SIDE_PANEL.COPIED') });
};

const InfoRow = ({
  icon,
  value,
  onPress,
}: {
  icon: React.ReactNode;
  value: string;
  onPress?: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable onPress={onPress} style={tailwind.style('flex-row items-center gap-2 py-1')}>
      {icon}
      <Text style={tailwind.style('flex-1 text-sm text-gray-950')} numberOfLines={1}>
        {value}
      </Text>
      <Pressable onPress={() => copyValue(value)} hitSlop={8}>
        <Text style={tailwind.style('text-xs text-gray-700')}>{i18n.t('SIDE_PANEL.COPY')}</Text>
      </Pressable>
    </Pressable>
  );
};

const PencilGlyph = ({ stroke }: { stroke: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 20h4.2L19.1 9.1a1.8 1.8 0 0 0 0-2.5l-1.7-1.7a1.8 1.8 0 0 0-2.5 0L4 15.8V20Z"
      stroke={stroke}
      strokeWidth={1.7}
      strokeLinejoin="round"
    />
    <Path d="M13.2 6.6l4.2 4.2" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
  </Svg>
);

const MergeGlyph = ({ stroke }: { stroke: string }) => (
  <Svg width="100%" height="100%" viewBox="0 0 24 24" fill="none">
    <Path d="M7 4v8.2a4 4 0 0 0 4 4H17" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
    <Path d="M17 7v13" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
    <Path
      d="M14 10l3-3 3 3"
      stroke={stroke}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

const ActionButton = ({
  label,
  onPress,
  danger,
  children,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) => {
  const tailwind = useTailwind();
  const backgroundColor = danger
    ? tailwind.isDark
      ? 'rgba(255, 99, 92, 0.28)'
      : undefined
    : tailwind.isDark
      ? (tailwind.color('bg-gray-400') as string)
      : undefined;
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={[
        tailwind.style(
          'w-11 h-11 rounded-xl items-center justify-center',
          !tailwind.isDark && (danger ? 'bg-ruby-100' : 'bg-gray-100'),
        ),
        backgroundColor ? { backgroundColor } : null,
      ]}>
      {children}
    </Pressable>
  );
};

const MacroRows = () => {
  const tailwind = useTailwind();
  const macros = useAppSelector(selectAllMacros);
  const { executeMacro, executingMacroId } = useMacroContext();
  if (!macros.length) {
    return <Text style={tailwind.style('text-sm text-gray-700')}>{i18n.t('MACRO.NO_MACROS')}</Text>;
  }
  return (
    <View>
      {macros.map(macro => (
        <Pressable
          key={macro.id}
          disabled={executingMacroId === macro.id}
          onPress={() => executeMacro(macro)}
          style={tailwind.style(
            'flex-row items-center justify-between py-2.5 border-b border-blackA-A3',
          )}>
          <Text style={tailwind.style('flex-1 text-sm text-gray-950')}>{macro.name}</Text>
          <Text style={tailwind.style('text-xs font-inter-medium-24 text-blue-800')}>
            {i18n.t('MACRO.ACTIONS.RUN')}
          </Text>
        </Pressable>
      ))}
    </View>
  );
};

export const ContactSidePanel = ({ onClose }: ContactSidePanelProps) => {
  const tailwind = useTailwind();
  const iconInk = tailwind.isDark ? '#F4F4F5' : '#3A3A3A';
  const dangerInk = tailwind.isDark ? '#FFD2CC' : '#9F1239';
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const { updateParticipantSheetRef } = useRefsContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const contactId = conversation?.meta?.sender?.id;
  const attributeDefinitions = useAppSelector(getContactCustomAttributes);
  const previousConversations = useAppSelector(selectContactConversations);
  const participants =
    useAppSelector(state =>
      selectConversationParticipantsByConversationId(state, conversationId),
    ) ?? [];
  const currentUser = useAppSelector(selectUser);

  const [contact, setContact] = useState<ContactRecord | null>(null);
  const [notes, setNotes] = useState<ContactNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [merging, setMerging] = useState(false);
  const [draft, setDraft] = useState({ name: '', email: '', phone: '' });
  const [noteDraft, setNoteDraft] = useState('');
  const [mergeQuery, setMergeQuery] = useState('');
  const [mergeResults, setMergeResults] = useState<ContactRecord[]>([]);
  const [open, setOpen] = useState({
    actions: true,
    advanced: false,
    macros: false,
    info: false,
    attributes: false,
    notes: false,
    previous: false,
    participants: false,
  });

  const toggle = (key: keyof typeof open) =>
    setOpen(current => ({ ...current, [key]: !current[key] }));

  useEffect(() => {
    if (!contactId) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    Promise.all([fetchContactRecord(contactId), fetchContactNotes(contactId)])
      .then(([nextContact, nextNotes]) => {
        if (!active) return;
        setContact(nextContact);
        setNotes(nextNotes);
        dispatch(addContact(nextContact as Contact));
      })
      .catch(error => {
        if (!active) return;
        showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.CONTACT_LOAD_ERROR')) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    dispatch(contactConversationActions.getContactConversations({ contactId }));
    dispatch(conversationParticipantActions.index({ conversationId }));
    dispatch(macroActions.fetchMacros());
    return () => {
      active = false;
    };
  }, [contactId, conversationId, dispatch]);

  const saveContact = async () => {
    if (!contact) return;
    try {
      const updated = await updateContactRecord(contact.id, {
        name: draft.name.trim(),
        email: draft.email.trim(),
        phone_number: draft.phone.trim(),
      });
      setContact(updated);
      dispatch(addContact(updated as Contact));
      setEditing(false);
      showToast({ message: i18n.t('SIDE_PANEL.CONTACT_SAVED') });
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.CONTACT_SAVE_ERROR')) });
    }
  };

  const removeContact = () => {
    if (!contact) return;
    const warning = [
      contact.activeSalesOpportunitiesCount
        ? i18n.t('SIDE_PANEL.ACTIVE_OPPORTUNITIES', {
            count: contact.activeSalesOpportunitiesCount,
          })
        : '',
      contact.archivedSalesOpportunitiesCount
        ? i18n.t('SIDE_PANEL.ARCHIVED_OPPORTUNITIES', {
            count: contact.archivedSalesOpportunitiesCount,
          })
        : '',
      i18n.t('SIDE_PANEL.DELETE_CONFIRM', { name: contact.name || '' }),
    ]
      .filter(Boolean)
      .join(' ');
    Alert.alert(i18n.t('SIDE_PANEL.DELETE_CONTACT'), warning, [
      { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SIDE_PANEL.DELETE'),
        style: 'destructive',
        onPress: () => {
          deleteContactRecord(contact.id)
            .then(() => {
              onClose();
              if (navigation.canGoBack()) navigation.dispatch(StackActions.pop());
            })
            .catch(error => {
              showToast({
                message: panelErrorText(error, i18n.t('SIDE_PANEL.CONTACT_DELETE_ERROR')),
              });
            });
        },
      },
    ]);
  };

  const runMergeSearch = async () => {
    const query = mergeQuery.trim();
    if (query.length < 2) return;
    try {
      const results = await searchContacts(query);
      setMergeResults(results.filter(item => item.id !== contact?.id));
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.CONTACT_SEARCH_ERROR')) });
    }
  };

  const mergeWith = (other: ContactRecord) => {
    if (!contact) return;
    Alert.alert(
      i18n.t('SIDE_PANEL.MERGE'),
      i18n.t('SIDE_PANEL.MERGE_CONFIRM', { name: other.name || '' }),
      [
        { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
        {
          text: i18n.t('SIDE_PANEL.MERGE'),
          onPress: () => {
            mergeContacts(contact.id, other.id)
              .then(() => fetchContactRecord(contact.id))
              .then(updated => {
                setContact(updated);
                setMerging(false);
                showToast({ message: i18n.t('SIDE_PANEL.MERGED') });
              })
              .catch(error => {
                showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.MERGE_ERROR')) });
              });
          },
        },
      ],
    );
  };

  const saveNote = async () => {
    if (!contact || !noteDraft.trim()) return;
    try {
      const note = await createContactNote(contact.id, noteDraft.trim());
      setNotes(current => [note, ...current]);
      setNoteDraft('');
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.NOTE_SAVE_ERROR')) });
    }
  };

  const removeNote = async (noteId: number) => {
    if (!contact) return;
    try {
      await deleteContactNote(contact.id, noteId);
      setNotes(current => current.filter(note => note.id !== noteId));
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.NOTE_DELETE_ERROR')) });
    }
  };

  const saveAttribute = async (attributeKey: string, value: string) => {
    if (!contact) return;
    try {
      const updated = await updateContactRecord(contact.id, {
        custom_attributes: { [attributeKey]: value },
      });
      setContact(updated);
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.ATTRIBUTE_SAVE_ERROR')) });
    }
  };

  if (loading) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        <PanelHeader title={i18n.t('SIDE_PANEL.CONTACT')} onClose={onClose} />
        <PanelSpinner />
      </View>
    );
  }

  if (!contact) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        <PanelHeader title={i18n.t('SIDE_PANEL.CONTACT')} onClose={onClose} />
        <PanelEmpty title={i18n.t('SIDE_PANEL.CONTACT_EMPTY')} />
      </View>
    );
  }

  const location = contactLocationLabel(contact);
  const conversations = previousConversations[contact.id] ?? [];
  const gray = tailwind.color('text-gray-800');

  return (
    <View style={tailwind.style('flex-1 bg-white')}>
      <PanelHeader title={i18n.t('SIDE_PANEL.CONTACT')} onClose={onClose} />
      <ScrollView
        contentContainerStyle={tailwind.style('px-4 pb-10')}
        keyboardShouldPersistTaps="handled">
        <View style={tailwind.style('pt-4 pb-3')}>
          <Avatar
            src={contact.thumbnail ? { uri: contact.thumbnail } : undefined}
            name={contact.name || ''}
            size="2xl"
          />
          <View style={tailwind.style('flex-row items-center gap-2 mt-3')}>
            <Text style={tailwind.style('text-lg font-inter-medium-24 text-gray-950')}>
              {contact.name}
            </Text>
            <Pressable
              onPress={() =>
                showToast({
                  message: i18n.t('SIDE_PANEL.CREATED_AT', {
                    when: formatStamp(contact.createdAt),
                  }),
                })
              }
              hitSlop={6}>
              <Text style={tailwind.style('text-gray-700')}>ⓘ</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onClose();
                navigation.dispatch(
                  StackActions.push('ContactDetails', { conversationId, contactId: contact.id }),
                );
              }}
              hitSlop={6}
              accessibilityLabel={i18n.t('SIDE_PANEL.OPEN_PROFILE')}>
              <Text style={tailwind.style('text-gray-700')}>↗</Text>
            </Pressable>
          </View>
          {contact.additionalAttributes.description ? (
            <Text style={tailwind.style('mt-1 text-sm text-gray-800')}>
              {contact.additionalAttributes.description}
            </Text>
          ) : null}
          {editing ? (
            <View style={tailwind.style('mt-3 gap-2')}>
              <TextInput
                value={draft.name}
                onChangeText={name => setDraft(current => ({ ...current, name }))}
                placeholder={i18n.t('SIDE_PANEL.NAME')}
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
              <TextInput
                value={draft.email}
                onChangeText={email => setDraft(current => ({ ...current, email }))}
                placeholder={i18n.t('SIDE_PANEL.EMAIL')}
                autoCapitalize="none"
                keyboardType="email-address"
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
              <TextInput
                value={draft.phone}
                onChangeText={phone => setDraft(current => ({ ...current, phone }))}
                placeholder={i18n.t('SIDE_PANEL.PHONE')}
                keyboardType="phone-pad"
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
              <Pressable onPress={saveContact} style={tailwind.style('self-start py-2')}>
                <Text style={tailwind.style('text-blue-800 font-inter-medium-24')}>
                  {i18n.t('SIDE_PANEL.SAVE')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={tailwind.style('mt-2')}>
              {hasContactValue(contact.email) ? (
                <InfoRow
                  icon={<Icon icon={<MailIcon stroke={gray} />} size={16} />}
                  value={contact.email || ''}
                  onPress={() => Linking.openURL(`mailto:${contact.email}`)}
                />
              ) : null}
              {hasContactValue(contact.phoneNumber) ? (
                <InfoRow
                  icon={<Icon icon={<PhoneIcon stroke={gray} />} size={16} />}
                  value={contact.phoneNumber || ''}
                  onPress={() => Linking.openURL(`tel:${contact.phoneNumber}`)}
                />
              ) : null}
              {hasContactValue(contact.identifier) ? (
                <InfoRow icon={<Text>✆</Text>} value={contact.identifier || ''} />
              ) : null}
              {hasContactValue(contact.additionalAttributes.companyName) ? (
                <InfoRow
                  icon={<Text>🏢</Text>}
                  value={contact.additionalAttributes.companyName || ''}
                />
              ) : null}
              {location ? <InfoRow icon={<Text>⚑</Text>} value={location} /> : null}
            </View>
          )}
          <View style={tailwind.style('flex-row gap-2 mt-3')}>
            <ActionButton label={i18n.t('SIDE_PANEL.MESSAGE')} onPress={onClose}>
              <Icon icon={<ChatIcon stroke={iconInk} strokeWidth={1.8} />} size={20} />
            </ActionButton>
            <ActionButton
              label={i18n.t('SIDE_PANEL.EDIT')}
              onPress={() => {
                setDraft({
                  name: contact.name || '',
                  email: contact.email || '',
                  phone: contact.phoneNumber || '',
                });
                setEditing(current => !current);
                setMerging(false);
              }}>
              <Icon icon={<PencilGlyph stroke={iconInk} />} size={20} />
            </ActionButton>
            {currentUser?.role === 'administrator' ? (
              <ActionButton
                label={i18n.t('SIDE_PANEL.MERGE')}
                onPress={() => {
                  setMerging(current => !current);
                  setEditing(false);
                }}>
                <Icon icon={<MergeGlyph stroke={iconInk} />} size={20} />
              </ActionButton>
            ) : null}
            <ActionButton
              label={i18n.t('SIDE_PANEL.DELETE_CONTACT')}
              onPress={removeContact}
              danger>
              <Icon icon={<Trash stroke={dangerInk} />} size={20} />
            </ActionButton>
          </View>
          {merging ? (
            <View style={tailwind.style('mt-3 gap-2')}>
              <TextInput
                value={mergeQuery}
                onChangeText={setMergeQuery}
                onSubmitEditing={runMergeSearch}
                placeholder={i18n.t('SIDE_PANEL.MERGE_SEARCH')}
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
              <Pressable onPress={runMergeSearch}>
                <Text style={tailwind.style('text-blue-800')}>{i18n.t('SIDE_PANEL.SEARCH')}</Text>
              </Pressable>
              {mergeResults.map(item => (
                <Pressable
                  key={item.id}
                  onPress={() => mergeWith(item)}
                  style={tailwind.style('py-2')}>
                  <Text style={tailwind.style('text-sm text-gray-950')}>{item.name}</Text>
                  <Text style={tailwind.style('text-xs text-gray-700')}>
                    {item.email || item.phoneNumber}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={tailwind.style('gap-3')}>
          <AccordionCard
            title={i18n.t('SIDE_PANEL.CONVERSATION_ACTIONS')}
            open={open.actions}
            bleed
            onToggle={() => toggle('actions')}>
            <ConversationActionsSection />
          </AccordionCard>
          <AccordionCard
            title={i18n.t('SIDE_PANEL.ADVANCED')}
            open={open.advanced}
            onToggle={() => toggle('advanced')}>
            <View style={tailwind.style('gap-2')}>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.MACROS')}
                open={open.macros}
                onToggle={() => toggle('macros')}>
                <MacroProvider conversationId={conversationId} onClose={onClose}>
                  <MacroRows />
                </MacroProvider>
              </AccordionCard>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.CONVERSATION_INFO')}
                open={open.info}
                onToggle={() => toggle('info')}>
                {conversation ? <ConversationMetaInformation conversation={conversation} /> : null}
              </AccordionCard>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.CONTACT_ATTRIBUTES')}
                open={open.attributes}
                onToggle={() => toggle('attributes')}>
                {attributeDefinitions.length ? (
                  attributeDefinitions.map(attribute => (
                    <View key={attribute.id} style={tailwind.style('py-2')}>
                      <Text style={tailwind.style('text-xs text-gray-700')}>
                        {attribute.attributeDisplayName}
                      </Text>
                      <TextInput
                        defaultValue={
                          contact.customAttributes?.[camelCase(attribute.attributeKey)] ?? ''
                        }
                        onEndEditing={event =>
                          saveAttribute(attribute.attributeKey, event.nativeEvent.text)
                        }
                        style={tailwind.style(
                          'h-9 px-2 mt-1 rounded-lg bg-white text-sm text-gray-950',
                        )}
                      />
                    </View>
                  ))
                ) : (
                  <Text style={tailwind.style('text-sm text-gray-700')}>
                    {i18n.t('SIDE_PANEL.ATTRIBUTES_EMPTY')}
                  </Text>
                )}
              </AccordionCard>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.NOTES')}
                open={open.notes}
                onToggle={() => toggle('notes')}>
                <TextInput
                  value={noteDraft}
                  onChangeText={setNoteDraft}
                  placeholder={i18n.t('SIDE_PANEL.NOTE_PLACEHOLDER')}
                  style={tailwind.style('h-10 px-3 rounded-lg bg-white text-gray-950')}
                />
                <Pressable onPress={saveNote} style={tailwind.style('py-2')}>
                  <Text style={tailwind.style('text-blue-800')}>
                    {i18n.t('SIDE_PANEL.ADD_NOTE')}
                  </Text>
                </Pressable>
                {notes.map(note => (
                  <View key={note.id} style={tailwind.style('py-2 border-t border-blackA-A3')}>
                    <Text style={tailwind.style('text-sm text-gray-950')}>{note.content}</Text>
                    <View style={tailwind.style('flex-row items-center justify-between mt-1')}>
                      <Text style={tailwind.style('text-xs text-gray-700')}>
                        {note.user?.name} {formatStamp(note.createdAt)}
                      </Text>
                      <Pressable onPress={() => removeNote(note.id)}>
                        <Text style={tailwind.style('text-xs text-ruby-800')}>
                          {i18n.t('SIDE_PANEL.DELETE')}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </AccordionCard>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.PREVIOUS_CONVERSATIONS')}
                open={open.previous}
                onToggle={() => toggle('previous')}>
                {conversations.filter(item => item.id !== conversationId).length ? (
                  conversations
                    .filter(item => item.id !== conversationId)
                    .map(item => (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          onClose();
                          navigation.dispatch(
                            StackActions.push('ChatScreen', { conversationId: item.id }),
                          );
                        }}
                        style={tailwind.style('py-2')}>
                        <Text style={tailwind.style('text-sm text-gray-950')}>
                          #{item.id} ·{' '}
                          {item.meta?.sender?.name || i18n.t('SIDE_PANEL.CONVERSATION')}
                        </Text>
                      </Pressable>
                    ))
                ) : (
                  <Text style={tailwind.style('text-sm text-gray-700')}>
                    {i18n.t('SIDE_PANEL.PREVIOUS_EMPTY')}
                  </Text>
                )}
              </AccordionCard>
              <AccordionCard
                title={i18n.t('SIDE_PANEL.PARTICIPANTS')}
                open={open.participants}
                onToggle={() => toggle('participants')}>
                <AddParticipantList
                  conversationParticipants={participants}
                  conversationId={conversationId}
                  onAddParticipant={() => {
                    if (!conversation) return;
                    dispatch(selectSingleConversation(conversation));
                    updateParticipantSheetRef.current?.present();
                  }}
                />
              </AccordionCard>
            </View>
          </AccordionCard>
        </View>
      </ScrollView>
    </View>
  );
};
