import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';

import { CheckIcon, CloseIcon, SearchIcon } from './crmIcons';
import { CRM_TONES } from './crmUi';
import { OpportunityAvatar } from './OpportunityParts';

export type ContactChoiceData = {
  id: number;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  phoneNumber?: string | null;
};

export type ContactMode = 'existing' | 'new';

const FIELD_FILL = '#F6F6F8';
const SOFT = '#444444';
const SELECTED_FILL = '#EAF7EC';
const SELECTED_LINE = '#14633B';
const IDLE_LINE = '#E3E3E8';
const RADIO_LINE = '#B9BCC4';

export const contactPhone = (contact: ContactChoiceData) =>
  contact.phoneNumber || contact.phone || contact.email || '';

export const contactDisplayName = (contact: ContactChoiceData) =>
  contact.name?.trim() || i18n.t('CRM.NO_NAME');

export const InsetField = ({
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

export const ContactChoice = ({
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
  const name = contactDisplayName(contact);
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

export const ContactModeTabs = ({
  mode,
  onChange,
}: {
  mode: ContactMode;
  onChange: (mode: ContactMode) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const idleText = palette.isDark ? palette.muted : SOFT;
  return (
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
            onPress={() => onChange(item)}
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
  );
};

export const ContactSearchField = ({
  query,
  searching,
  onChange,
}: {
  query: string;
  searching: boolean;
  onChange: (value: string) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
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
        onChangeText={onChange}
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
          onPress={() => onChange('')}>
          <CloseIcon color={palette.subtle} size={18} />
        </Pressable>
      ) : null}
    </View>
  );
};
