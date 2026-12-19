import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components-next';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { searchContacts } from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { showToast } from '@/utils/toastUtils';
import { useTabBarHeight } from '@/utils';

import { SearchIcon } from './components/crmIcons';
import { CRM_TONES, CrmField } from './components/crmUi';
import { hasCrmAdminAccess, isGiaColumn } from './crmModel';
import {
  createBoardOpportunity,
  ExistingContactsError,
  fetchInboxBoards,
  type ExistingContact,
} from './crmService';
import type { KanbanColumn } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'CreateOpportunity'>;
type ContactMode = 'existing' | 'new';

const contactLine = (contact: {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  phoneNumber?: string | null;
}) =>
  [contact.name, contact.email || contact.phone || contact.phoneNumber].filter(Boolean).join(' · ');

const CreateOpportunityScreen = ({ navigation, route }: Props) => {
  const { boardId, columnId: initialColumnId, inboxId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [columnId, setColumnId] = useState(initialColumnId);
  const [mode, setMode] = useState<ContactMode>('existing');
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [selected, setSelected] = useState<ContactRecord | null>(null);
  const [searching, setSearching] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [title, setTitle] = useState('');
  const [product, setProduct] = useState('');
  const [service, setService] = useState('');
  const [existing, setExisting] = useState<ExistingContact[]>([]);
  const [saving, setSaving] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchInboxBoards(inboxId)
      .then(boards => {
        if (cancelled) return;
        setColumns(boards.find(board => board.id === boardId)?.columns ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [boardId, inboxId]);

  const stage = columns.find(item => item.id === columnId);
  const stageLocked = (item: KanbanColumn) => isGiaColumn(item) && !isAdmin;
  const canSave =
    Boolean(columnId) &&
    (mode === 'existing' ? Boolean(selected) : Boolean(name.trim())) &&
    !saving;

  const search = async () => {
    const term = query.trim();
    if (!term) return;
    setSearching(true);
    try {
      setContacts(await searchContacts(term));
    } catch {
      showToast({ message: i18n.t('CRM.CONTACT_SEARCH_ERROR') });
    } finally {
      setSearching(false);
    }
  };

  const save = async (contactId?: number) => {
    if (!columnId || saving) return;
    if (!contactId && mode === 'existing' && !selected) {
      showToast({ message: i18n.t('CRM.CONTACT_REQUIRED') });
      return;
    }
    if (!contactId && mode === 'new' && !name.trim()) {
      showToast({ message: i18n.t('CRM.NAME_REQUIRED') });
      return;
    }
    setSaving(true);
    try {
      const created = await createBoardOpportunity({
        columnId,
        title,
        product,
        service,
        contactId: contactId ?? (mode === 'existing' ? selected?.id : undefined),
        contact: contactId || mode === 'existing' ? undefined : { name, phone, email },
      });
      showToast({ message: i18n.t('CRM.CREATED') });
      navigation.replace('Opportunity', { opportunityId: created.id });
    } catch (error) {
      if (error instanceof ExistingContactsError) {
        setExisting(error.contacts);
        return;
      }
      showToast({ message: error instanceof Error ? error.message : i18n.t('CRM.CREATE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 28 }}>
        <PageHeader title={i18n.t('CRM.CREATE')} onBack={() => navigation.goBack()} />
        <View style={tailwind.style('px-4')}>
          <View
            style={[
              tailwind.style('flex-row p-1 rounded-xl mb-4'),
              { backgroundColor: palette.field },
            ]}>
            {(['existing', 'new'] as const).map(item => (
              <Pressable
                key={item}
                accessibilityRole="button"
                onPress={() => {
                  setMode(item);
                  setExisting([]);
                }}
                style={[
                  tailwind.style('flex-1 h-10 rounded-lg items-center justify-center'),
                  { backgroundColor: mode === item ? palette.canvas : 'transparent' },
                ]}>
                <Text
                  style={[
                    tailwind.style('text-sm font-inter-medium-24'),
                    { color: mode === item ? palette.ink : palette.muted },
                  ]}>
                  {i18n.t(item === 'existing' ? 'CRM.EXISTING_CONTACT' : 'CRM.NEW_CONTACT')}
                </Text>
              </Pressable>
            ))}
          </View>

          {mode === 'existing' ? (
            <>
              <View style={tailwind.style('flex-row items-center mb-3')}>
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  onSubmitEditing={() => void search()}
                  placeholder={i18n.t('CRM.SEARCH_CONTACT')}
                  placeholderTextColor={palette.subtle}
                  style={[
                    tailwind.style('flex-1 h-11 rounded-xl px-3 text-base font-inter-normal-20'),
                    { backgroundColor: palette.field, color: palette.ink },
                  ]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CRM.SEARCH_CONTACT')}
                  onPress={() => void search()}
                  style={[
                    tailwind.style('w-11 h-11 rounded-xl items-center justify-center ml-2'),
                    { backgroundColor: CRM_TONES.success },
                  ]}>
                  {searching ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <SearchIcon color="#FFFFFF" size={18} />
                  )}
                </Pressable>
              </View>
              {contacts.map(contact => {
                const active = selected?.id === contact.id;
                return (
                  <Pressable
                    key={contact.id}
                    accessibilityRole="button"
                    onPress={() => setSelected(contact)}
                    style={[
                      tailwind.style('rounded-xl px-3 py-2 mb-2'),
                      { backgroundColor: active ? palette.ink : palette.field },
                    ]}>
                    <Text
                      style={{
                        color: active ? palette.canvas : palette.ink,
                        fontFamily: 'Inter-500-24',
                      }}>
                      {contactLine(contact) || i18n.t('CRM.NO_NAME')}
                    </Text>
                  </Pressable>
                );
              })}
            </>
          ) : (
            <>
              <CrmField label={i18n.t('CRM.NAME')} value={name} onChangeText={setName} />
              <CrmField
                label={i18n.t('CRM.PHONE')}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />
              <CrmField
                label={i18n.t('CRM.EMAIL')}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
            </>
          )}

          {existing.length ? (
            <View style={tailwind.style('mb-3')}>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-normal-20 mb-2'),
                  { color: palette.muted },
                ]}>
                {i18n.t('CRM.EXISTING_FOUND')}
              </Text>
              {existing.map(contact => (
                <Pressable
                  key={contact.id}
                  accessibilityRole="button"
                  onPress={() => void save(contact.id)}
                  style={[
                    tailwind.style('rounded-xl px-3 py-2 mb-2'),
                    { backgroundColor: palette.field },
                  ]}>
                  <Text style={{ color: palette.ink, fontFamily: 'Inter-500-24' }}>
                    {i18n.t('CRM.USE_EXISTING')} · {contactLine(contact)}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <CrmField label={i18n.t('CRM.TITLE_FIELD')} value={title} onChangeText={setTitle} />
          <CrmField label={i18n.t('CRM.PRODUCT')} value={product} onChangeText={setProduct} />
          <CrmField label={i18n.t('CRM.SERVICE')} value={service} onChangeText={setService} />

          <Text
            style={[
              tailwind.style('text-xs font-inter-medium-24 mb-1'),
              { color: palette.subtle },
            ]}>
            {i18n.t('CRM.STAGE')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setStagesOpen(open => !open)}
            style={[
              tailwind.style('h-11 rounded-xl px-3 mb-2 flex-row items-center'),
              { backgroundColor: palette.field },
            ]}>
            <Text
              style={[
                tailwind.style('flex-1 text-base font-inter-normal-20'),
                { color: palette.ink },
              ]}>
              {stage?.name || i18n.t('CRM.STAGE')}
            </Text>
          </Pressable>
          {stagesOpen
            ? columns.map(item => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  disabled={stageLocked(item)}
                  onPress={() => {
                    setColumnId(item.id);
                    setStagesOpen(false);
                  }}
                  style={[
                    tailwind.style('h-11 rounded-xl px-3 mb-2 flex-row items-center'),
                    { backgroundColor: item.id === columnId ? palette.ink : palette.field },
                  ]}>
                  <View
                    style={[
                      tailwind.style('w-2 h-2 rounded-full mr-2'),
                      { backgroundColor: item.color },
                    ]}
                  />
                  <Text
                    style={{
                      color: item.id === columnId ? palette.canvas : palette.ink,
                      opacity: stageLocked(item) ? 0.4 : 1,
                      fontFamily: 'Inter-500-24',
                    }}>
                    {item.name}
                  </Text>
                </Pressable>
              ))
            : null}

          <Button
            testID="crm-submit"
            text={i18n.t('CRM.CREATE')}
            isLoading={saving}
            disabled={!canSave}
            handlePress={() => void save()}
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default CreateOpportunityScreen;
