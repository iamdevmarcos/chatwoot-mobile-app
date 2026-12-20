import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { SideToolbarButton } from '@/components-next/side-toolbar';
import { useSideToolbar } from '@/context';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { searchContacts } from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { ChevronLeft } from '@/svg-icons';
import { useHaptic, useSideTabBarLayout, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import {
  ContactChoice,
  ContactModeTabs,
  ContactSearchField,
  contactDisplayName,
  InsetField,
} from './components/ContactFields';
import { CrmCircleButton } from './components/CrmCircleButton';
import { ChevronDownIcon } from './components/crmIcons';
import { CRM_TONES, ScalePressable, SheetRow, SheetTitle } from './components/crmUi';
import {
  contactPhoneForApi,
  contactPhoneInput,
  hasCrmAdminAccess,
  isGiaColumn,
  newContactIssue,
} from './crmModel';
import {
  createBoardOpportunity,
  ExistingContactsError,
  fetchInboxBoards,
  type ExistingContact,
} from './crmService';
import type { KanbanColumn } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'CreateOpportunity'>;
type ContactMode = 'existing' | 'new';
type FieldName = 'name' | 'phone' | 'email' | 'title' | 'product' | 'service';

const SEARCH_DELAY_MS = 350;
const FIELD_FILL = '#F6F6F8';
const SOFT = '#444444';

const SectionLabel = ({ title }: { title: string }) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Text
      style={[
        tailwind.style('text-xs font-inter-semibold-20 mt-5 mb-2 mx-1 uppercase'),
        { color: palette.isDark ? palette.muted : SOFT },
      ]}>
      {title}
    </Text>
  );
};

const CreateOpportunityScreen = ({ navigation, route }: Props) => {
  const { boardId, columnId: initialColumnId, inboxId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const sideTabBar = useSideTabBarLayout();
  const haptic = useHaptic();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const stageSheet = useRef<SheetRef>(null);
  const searchToken = useRef(0);
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  const [columnId, setColumnId] = useState(initialColumnId);
  const [mode, setMode] = useState<ContactMode>('existing');
  const [query, setQuery] = useState('');
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [resultCount, setResultCount] = useState<number | null>(null);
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
  const [focus, setFocus] = useState<FieldName | null>(null);
  const [footerHeight, setFooterHeight] = useState(180);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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

  const stage = columns.find(item => item.id === columnId);
  const stageLocked = (item: KanbanColumn) => isGiaColumn(item) && !isAdmin;
  const contactIssue = mode === 'new' ? newContactIssue({ name, phone, email }) : null;
  const blockedStage = Boolean(stage && stageLocked(stage));
  const ready =
    Boolean(columnId) &&
    !blockedStage &&
    existing.length === 0 &&
    (mode === 'existing' ? Boolean(selected) : contactIssue == null);
  const who = mode === 'existing' ? (selected ? contactDisplayName(selected) : '') : name.trim();
  const hint = (() => {
    if (existing.length) return i18n.t('CRM.EXISTING_FOUND');
    if (blockedStage) return i18n.t('CRM.MOVE_BLOCKED_GIA');
    if (mode === 'existing' && !selected) return i18n.t('CRM.CONTACT_REQUIRED');
    if (contactIssue === 'name') return i18n.t('CRM.NAME_MISSING');
    if (contactIssue === 'phone') return i18n.t('CRM.PHONE_MISSING');
    if (contactIssue === 'phone_invalid') return i18n.t('CRM.PHONE_INVALID');
    if (contactIssue === 'email') return i18n.t('CRM.EMAIL_INVALID');
    return [who, stage?.name].filter(Boolean).join(' · ');
  })();

  const clearExisting = () => setExisting([]);

  const save = async (contactId?: number) => {
    if (!columnId || saving) return;
    if (!contactId && !ready) return;
    setSaving(true);
    try {
      const created = await createBoardOpportunity({
        columnId,
        title,
        product,
        service,
        contactId: contactId ?? (mode === 'existing' ? selected?.id : undefined),
        contact:
          contactId || mode === 'existing'
            ? undefined
            : { name, phone: contactPhoneForApi(phone), email },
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
  const fieldFill = palette.isDark ? palette.field : FIELD_FILL;
  const selectedInResults = selected != null && contacts.some(item => item.id === selected.id);
  const keyboardLift = Platform.OS === 'ios' && keyboardHeight > tabBarHeight ? keyboardHeight : 0;

  useEffect(() => {
    if (keyboardLift === 0) return;
    if (focus !== 'title' && focus !== 'product' && focus !== 'service') return;
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [focus, keyboardLift]);

  const choose = (contact: ContactRecord) => {
    Keyboard.dismiss();
    setSelected(current => (current?.id === contact.id ? null : contact));
  };

  return (
    <View
      style={[
        tailwind.style('flex-1'),
        {
          backgroundColor: palette.canvas,
          paddingTop: insets.top + (sideTabBar?.contentTopPadding ?? 0),
        },
      ]}>
      <View style={tailwind.style('flex-row items-center justify-between px-4 h-12')}>
        {isSide ? (
          <View style={{ width: 40 }} />
        ) : (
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
          numberOfLines={1}
          accessibilityRole="header"
          style={[tailwind.style('text-base font-inter-semibold-20'), { color: palette.ink }]}>
          {i18n.t('CRM.CREATE')}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        ref={scrollRef}
        style={tailwind.style('flex-1')}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: footerHeight + keyboardLift + 16,
        }}>
        <ContactModeTabs
          mode={mode}
          onChange={item => {
            setMode(item);
            setExisting([]);
          }}
        />

        <SectionLabel title={i18n.t('CRM.SECTION_CONTACT')} />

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
              <ContactChoice contact={selected} selected onPress={() => setSelected(null)} />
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
              value={name}
              onChangeText={value => {
                setName(value);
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
            {existing.map(contact => (
              <ContactChoice
                key={contact.id}
                contact={contact}
                selected={false}
                hint={i18n.t('CRM.USE_EXISTING')}
                onPress={() => {
                  if (saving) return;
                  void save(contact.id);
                }}
              />
            ))}
          </View>
        )}

        <SectionLabel title={i18n.t('CRM.SECTION_DETAILS')} />
        <View style={{ gap: 10 }}>
          <Pressable
            testID="crm-stage"
            accessibilityRole="button"
            onPress={() => stageSheet.current?.present()}
            style={[
              tailwind.style('flex-row items-center'),
              {
                backgroundColor: fieldFill,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 9,
              },
            ]}>
            <View style={tailwind.style('flex-1')}>
              <Text
                style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
                {i18n.t('CRM.STAGE')}
              </Text>
              <View style={tailwind.style('flex-row items-center mt-0.5')}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    marginRight: 8,
                    backgroundColor: stage?.color || palette.subtle,
                  }}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    tailwind.style('flex-1 text-base font-inter-normal-20'),
                    { color: palette.ink },
                  ]}>
                  {stage?.name || i18n.t('CRM.STAGE')}
                </Text>
              </View>
            </View>
            <ChevronDownIcon color={palette.subtle} size={18} />
          </Pressable>
          <InsetField
            label={i18n.t('CRM.TITLE_FIELD')}
            value={title}
            onChangeText={setTitle}
            placeholder={i18n.t('CRM.OPTIONAL')}
            focused={focus === 'title'}
            onFocus={() => setFocus('title')}
            onBlur={() => setFocus(current => (current === 'title' ? null : current))}
          />
          <View style={tailwind.style('flex-row')}>
            <View style={tailwind.style('flex-1')}>
              <InsetField
                label={i18n.t('CRM.PRODUCT')}
                value={product}
                onChangeText={setProduct}
                placeholder={i18n.t('CRM.OPTIONAL')}
                focused={focus === 'product'}
                onFocus={() => setFocus('product')}
                onBlur={() => setFocus(current => (current === 'product' ? null : current))}
              />
            </View>
            <View style={{ width: 10 }} />
            <View style={tailwind.style('flex-1')}>
              <InsetField
                label={i18n.t('CRM.SERVICE')}
                value={service}
                onChangeText={setService}
                placeholder={i18n.t('CRM.OPTIONAL')}
                focused={focus === 'service'}
                onFocus={() => setFocus('service')}
                onBlur={() => setFocus(current => (current === 'service' ? null : current))}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <View
        onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: keyboardLift,
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: keyboardLift > 0 ? 12 : tabBarHeight + 12,
          backgroundColor: palette.canvas,
        }}>
        <Text
          numberOfLines={2}
          style={[
            tailwind.style('text-[13px] font-inter-normal-20 text-center mb-2.5'),
            { color: palette.muted },
          ]}>
          {hint}
        </Text>
        <ScalePressable
          testID="crm-submit"
          accessibilityRole="button"
          accessibilityState={{ disabled: !ready || saving, busy: saving }}
          disabled={!ready || saving}
          onPress={() => {
            haptic?.();
            void save();
          }}
          style={{
            height: 54,
            borderRadius: 27,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: ready ? CRM_TONES.neon : palette.isDark ? palette.mist : '#ECECF0',
          }}>
          {saving ? (
            <ActivityIndicator color={CRM_TONES.neonInk} />
          ) : (
            <Text
              style={[
                tailwind.style('text-[17px] font-inter-semibold-20'),
                { color: ready ? CRM_TONES.neonInk : palette.muted },
              ]}>
              {i18n.t('CRM.CREATE_ACTION')}
            </Text>
          )}
        </ScalePressable>
      </View>

      <Sheet
        ref={stageSheet}
        name="crm-create-stage"
        maxHeight={0.6}
        scrollable
        header={<SheetTitle title={i18n.t('CRM.STAGE')} />}>
        <ScrollView keyboardShouldPersistTaps="handled">
          {columns.map(item => {
            const locked = stageLocked(item);
            return (
              <SheetRow
                key={item.id}
                testID="crm-stage-option"
                label={item.name}
                dot={item.color}
                selected={item.id === columnId}
                locked={locked}
                onPress={() => {
                  if (locked) return;
                  setColumnId(item.id);
                  stageSheet.current?.dismiss();
                }}
              />
            );
          })}
        </ScrollView>
      </Sheet>
    </View>
  );
};

export default CreateOpportunityScreen;
