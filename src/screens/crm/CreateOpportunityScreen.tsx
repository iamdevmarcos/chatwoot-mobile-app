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
  TextInput,
  View,
  type KeyboardTypeOptions,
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

import { CrmCircleButton } from './components/CrmCircleButton';
import { CheckIcon, ChevronDownIcon, CloseIcon, SearchIcon } from './components/crmIcons';
import { CRM_TONES, ScalePressable, SheetRow, SheetTitle } from './components/crmUi';
import { OpportunityAvatar } from './components/OpportunityParts';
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
type ContactChoiceData = {
  id: number;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  phoneNumber?: string | null;
};
type FieldName = 'name' | 'phone' | 'email' | 'title' | 'product' | 'service';

const SEARCH_DELAY_MS = 350;
const FIELD_FILL = '#F6F6F8';
const SOFT = '#444444';
const SELECTED_FILL = '#EAF7EC';
const SELECTED_LINE = '#14633B';
const IDLE_LINE = '#E3E3E8';
const RADIO_LINE = '#B9BCC4';

const contactPhone = (contact: ContactChoiceData) =>
  contact.phoneNumber || contact.phone || contact.email || '';

const contactName = (contact: ContactChoiceData) => contact.name?.trim() || i18n.t('CRM.NO_NAME');

const InsetField = ({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  focused,
  onFocus,
  onBlur,
  prefix,
  testID,
  autoCapitalize = 'sentences',
  textContentType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
  prefix?: string;
  testID?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words';
  textContentType?: 'name' | 'telephoneNumber' | 'emailAddress';
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <View
      style={{
        backgroundColor: focused ? palette.canvas : palette.isDark ? palette.field : FIELD_FILL,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 9,
        borderWidth: 1.5,
        borderColor: focused ? palette.ink : 'transparent',
      }}>
      <Text style={[tailwind.style('text-xs font-inter-normal-20'), { color: palette.muted }]}>
        {label}
      </Text>
      <View style={tailwind.style('flex-row items-center mt-0.5')}>
        {prefix ? (
          <Text
            style={[
              tailwind.style('text-base font-inter-normal-20 mr-1.5'),
              { color: palette.muted },
            ]}>
            {prefix}
          </Text>
        ) : null}
        <TextInput
          testID={testID}
          value={value}
          onChangeText={onChangeText}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          placeholderTextColor="#8A8D94"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCapitalize !== 'none' && keyboardType !== 'phone-pad'}
          textContentType={textContentType}
          style={[
            tailwind.style('flex-1 text-base font-inter-normal-20 p-0'),
            { color: palette.ink, minHeight: 22 },
          ]}
        />
      </View>
    </View>
  );
};

const ContactChoice = ({
  contact,
  selected,
  onPress,
  hint,
}: {
  contact: ContactChoiceData;
  selected: boolean;
  onPress: () => void;
  hint?: string;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const name = contactName(contact);
  const detail = contactPhone(contact);
  const line = palette.isDark ? CRM_TONES.neon : SELECTED_LINE;
  return (
    <Pressable
      testID={`crm-contact-${contact.id}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        tailwind.style('flex-row items-center mb-2'),
        {
          borderRadius: 16,
          paddingVertical: 10,
          paddingHorizontal: 14,
          backgroundColor: selected
            ? palette.isDark
              ? 'rgba(20, 99, 59, 0.28)'
              : SELECTED_FILL
            : palette.canvas,
          borderWidth: 1.5,
          borderColor: selected ? line : palette.isDark ? palette.line : IDLE_LINE,
        },
      ]}>
      <OpportunityAvatar name={name} seed={contact.id} size={36} />
      <View style={tailwind.style('flex-1 min-w-0 mx-3')}>
        <Text
          numberOfLines={1}
          style={[tailwind.style('text-[15px] font-inter-semibold-20'), { color: palette.ink }]}>
          {name}
        </Text>
        {detail ? (
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[13px] font-inter-normal-20 mt-px'),
              { color: palette.muted },
            ]}>
            {detail}
          </Text>
        ) : null}
        {hint ? (
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[13px] font-inter-medium-24 mt-0.5'),
              { color: palette.check },
            ]}>
            {hint}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: selected ? line : 'transparent',
          borderWidth: selected ? 0 : 1.5,
          borderColor: palette.isDark ? palette.line : RADIO_LINE,
        }}>
        {selected ? (
          <CheckIcon color={palette.isDark ? CRM_TONES.neonInk : '#FFFFFF'} size={14} />
        ) : null}
      </View>
    </Pressable>
  );
};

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
  const who = mode === 'existing' ? (selected ? contactName(selected) : '') : name.trim();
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
  const idleText = palette.isDark ? palette.muted : SOFT;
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
        <View
          accessibilityRole="tablist"
          style={[
            tailwind.style('flex-row mt-3'),
            { height: 44, borderRadius: 14, padding: 3, backgroundColor: palette.field },
          ]}>
          {(['existing', 'new'] as const).map(item => {
            const active = mode === item;
            return (
              <Pressable
                key={item}
                testID={item === 'existing' ? 'crm-mode-existing' : 'crm-mode-new'}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setMode(item);
                  setExisting([]);
                }}
                style={[
                  tailwind.style('flex-1 items-center justify-center'),
                  {
                    borderRadius: 11,
                    backgroundColor: active ? palette.canvas : 'transparent',
                    shadowColor: '#000000',
                    shadowOpacity: active && !palette.isDark ? 0.15 : 0,
                    shadowRadius: 3,
                    shadowOffset: { width: 0, height: 1 },
                    elevation: active && !palette.isDark ? 2 : 0,
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[
                    tailwind.style(
                      active ? 'text-sm font-inter-semibold-20' : 'text-sm font-inter-normal-20',
                    ),
                    { color: active ? palette.ink : idleText },
                  ]}>
                  {i18n.t(item === 'existing' ? 'CRM.EXISTING_CONTACT' : 'CRM.NEW_CONTACT')}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <SectionLabel title={i18n.t('CRM.SECTION_CONTACT')} />

        {mode === 'existing' ? (
          <>
            <View
              style={[
                tailwind.style('flex-row items-center px-3.5'),
                { height: 48, borderRadius: 14, backgroundColor: palette.field },
              ]}>
              {searching ? (
                <ActivityIndicator color={palette.subtle} size="small" />
              ) : (
                <SearchIcon color={palette.subtle} size={20} />
              )}
              <TextInput
                testID="crm-contact-search"
                value={query}
                onChangeText={setQuery}
                placeholder={i18n.t('CRM.SEARCH_CONTACT')}
                placeholderTextColor="#8A8D94"
                returnKeyType="search"
                autoCorrect={false}
                autoCapitalize="none"
                style={[
                  tailwind.style('flex-1 ml-2.5 text-base font-inter-normal-20 p-0'),
                  { color: palette.ink },
                ]}
              />
              {query.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CRM.SEARCH_CLEAR')}
                  hitSlop={8}
                  onPress={() => setQuery('')}>
                  <CloseIcon color={palette.subtle} size={18} />
                </Pressable>
              ) : null}
            </View>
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
