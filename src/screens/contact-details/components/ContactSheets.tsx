import React, { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import i18n from '@/i18n';
import { searchContacts } from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { panelErrorText } from '@/screens/chat-screen/side-panels/PanelChrome';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { TrashIcon } from '@/screens/crm/components/crmIcons';
import {
  CRM_TONES,
  CrmButton,
  CrmField,
  SheetRow,
  SheetTitle,
} from '@/screens/crm/components/crmUi';
import { AndroidAttributeField } from '@/screens/resolve-attributes/AndroidAttributeField';
import { IOSAttributeRow } from '@/screens/resolve-attributes/IOSAttributeRow';
import { useTailwind } from '@/theme/useTailwind';
import type { CustomAttribute } from '@/types';
import { IOS_DESIGN } from '@/utils';
import {
  getAttributeValueError,
  getInitialAttributeValue,
  getSavedAttributeValue,
  type RequiredAttributeValue,
} from '@/utils/attributeUtils';
import { toCustomAttributeKey } from '@/utils/camelCaseKeys';

import { BlockIcon, MergeIcon, ShareIcon } from './contactPageIcons';

export type ContactDraft = { name: string; email: string; phone: string; company: string };

const MIN_QUERY_LENGTH = 2;

const DateField = IOS_DESIGN ? IOSAttributeRow : AndroidAttributeField;

const SheetBody = ({
  title,
  body,
  children,
}: {
  title: string;
  body?: string;
  children: ReactNode;
}) => {
  const tailwind = useTailwind();
  return (
    <ScrollView
      style={{ flexGrow: 0 }}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={tailwind.style('pb-8')}>
      <SheetTitle title={title} body={body} />
      {children}
    </ScrollView>
  );
};

export const MoreSheet = ({
  onMerge,
  onShare,
  onToggleBlock,
  onDelete,
  blocked,
}: {
  onMerge?: () => void;
  onShare?: () => void;
  onToggleBlock?: () => void;
  onDelete?: () => void;
  blocked: boolean;
}) => {
  const palette = useChatsPalette();
  return (
    <SheetBody title={i18n.t('CONTACT_PAGE.MORE')}>
      {onMerge ? (
        <SheetRow
          testID="contact-merge"
          label={i18n.t('CONTACT_PAGE.MERGE')}
          icon={<MergeIcon color={palette.ink} />}
          onPress={onMerge}
        />
      ) : null}
      {onShare ? (
        <SheetRow
          testID="contact-share"
          label={i18n.t('CONTACT_PAGE.SHARE')}
          icon={<ShareIcon color={palette.ink} />}
          onPress={onShare}
        />
      ) : null}
      {onToggleBlock ? (
        <SheetRow
          testID="contact-block"
          label={i18n.t(`CONVERSATION.MORE_ACTIONS.${blocked ? 'UNMUTE' : 'MUTE'}`)}
          icon={<BlockIcon color={palette.ink} />}
          onPress={onToggleBlock}
        />
      ) : null}
      {onDelete ? (
        <SheetRow
          testID="contact-delete"
          destructive
          label={i18n.t('SIDE_PANEL.DELETE_CONTACT')}
          icon={<TrashIcon color={CRM_TONES.error} />}
          onPress={onDelete}
        />
      ) : null}
    </SheetBody>
  );
};

export const EditContactSheet = ({
  initial,
  busy,
  onSave,
}: {
  initial: ContactDraft;
  busy: boolean;
  onSave: (draft: ContactDraft) => void;
}) => {
  const tailwind = useTailwind();
  const [draft, setDraft] = useState(initial);
  const set = (key: keyof ContactDraft) => (value: string) =>
    setDraft(current => ({ ...current, [key]: value }));
  return (
    <SheetBody title={i18n.t('CONTACT_PAGE.EDIT_TITLE')}>
      <View style={tailwind.style('px-5')}>
        <CrmField
          testID="contact-edit-name"
          label={i18n.t('SIDE_PANEL.NAME')}
          value={draft.name}
          onChangeText={set('name')}
        />
        <CrmField
          label={i18n.t('SIDE_PANEL.PHONE')}
          value={draft.phone}
          onChangeText={set('phone')}
          keyboardType="phone-pad"
        />
        <CrmField
          label={i18n.t('SIDE_PANEL.EMAIL')}
          value={draft.email}
          onChangeText={set('email')}
          keyboardType="email-address"
        />
        <CrmField
          label={i18n.t('CONTACT_DETAILS.COMPANY')}
          value={draft.company}
          onChangeText={set('company')}
        />
        <CrmButton
          testID="contact-edit-save"
          label={i18n.t('SIDE_PANEL.SAVE')}
          busy={busy}
          disabled={!draft.name.trim()}
          onPress={() => onSave(draft)}
        />
      </View>
    </SheetBody>
  );
};

export const NoteSheet = ({ busy, onSave }: { busy: boolean; onSave: (text: string) => void }) => {
  const tailwind = useTailwind();
  const [text, setText] = useState('');
  return (
    <SheetBody title={i18n.t('CONTACT_PAGE.NEW_NOTE')} body={i18n.t('CONTACT_PAGE.NOTE_HINT')}>
      <View style={tailwind.style('px-5')}>
        <CrmField
          testID="contact-note-text"
          label=""
          value={text}
          onChangeText={setText}
          placeholder={i18n.t('SIDE_PANEL.NOTE_PLACEHOLDER')}
          multiline
          autoFocus
        />
        <CrmButton
          testID="contact-note-save"
          label={i18n.t('SIDE_PANEL.SAVE')}
          busy={busy}
          disabled={!text.trim()}
          onPress={() => onSave(text.trim())}
        />
      </View>
    </SheetBody>
  );
};

export const MergeSheet = ({
  contactId,
  onPick,
}: {
  contactId: number;
  onPick: (contact: ContactRecord) => void;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [results, setResults] = useState<ContactRecord[]>([]);

  const search = async () => {
    setBusy(true);
    setMessage('');
    try {
      const found = (await searchContacts(query.trim())).filter(item => item.id !== contactId);
      setResults(found);
      if (!found.length) setMessage(i18n.t('CONTACT_PAGE.MERGE_EMPTY'));
    } catch (error) {
      setMessage(panelErrorText(error, i18n.t('SIDE_PANEL.CONTACT_SEARCH_ERROR')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SheetBody title={i18n.t('CONTACT_PAGE.MERGE')} body={i18n.t('CONTACT_PAGE.MERGE_HINT')}>
      <View style={tailwind.style('px-5')}>
        <CrmField
          testID="contact-merge-query"
          label=""
          value={query}
          onChangeText={setQuery}
          placeholder={i18n.t('SIDE_PANEL.MERGE_SEARCH')}
          autoFocus
        />
        <CrmButton
          testID="contact-merge-search"
          label={i18n.t('SIDE_PANEL.SEARCH')}
          busy={busy}
          disabled={query.trim().length < MIN_QUERY_LENGTH}
          onPress={() => void search()}
        />
        {message ? (
          <Text
            style={[
              tailwind.style('text-sm font-inter-normal-20 text-center mt-4'),
              { color: palette.muted },
            ]}>
            {message}
          </Text>
        ) : null}
      </View>
      {results.map(item => (
        <SheetRow
          key={item.id}
          label={item.name || i18n.t('NEW_CONVERSATION.UNTITLED')}
          hint={item.phoneNumber || item.email || ''}
          onPress={() => onPick(item)}
        />
      ))}
    </SheetBody>
  );
};

export const AttributeSheet = ({
  attribute,
  values,
  busy,
  onSave,
}: {
  attribute: CustomAttribute;
  values: Record<string, unknown>;
  busy: boolean;
  onSave: (value: string | number | boolean | null) => void;
}) => {
  const tailwind = useTailwind();
  const saved = getInitialAttributeValue(
    attribute,
    values[toCustomAttributeKey(attribute.attributeKey)],
  );
  const [value, setValue] = useState<RequiredAttributeValue>(saved);
  const type = attribute.attributeDisplayType;
  const empty = value === null || value === '';
  const error = empty ? null : getAttributeValueError(attribute, value);
  const errorText = error
    ? error === 'INVALID_INPUT' && attribute.regexCue
      ? attribute.regexCue
      : i18n.t(`CONVERSATION.REQUIRED_ATTRIBUTES.VALIDATIONS.${error}`)
    : null;
  const canClear = type !== 'checkbox' && saved !== '' && saved !== null;

  if (type === 'list' || type === 'checkbox') {
    const options =
      type === 'list'
        ? (attribute.attributeValues ?? []).map(option => ({ label: option, value: option }))
        : [
            { label: i18n.t('CONVERSATION.REQUIRED_ATTRIBUTES.CHECKBOX.YES'), value: true },
            { label: i18n.t('CONVERSATION.REQUIRED_ATTRIBUTES.CHECKBOX.NO'), value: false },
          ];
    return (
      <SheetBody title={attribute.attributeDisplayName}>
        {options.map(option => (
          <SheetRow
            key={option.label}
            label={option.label}
            selected={option.value === saved}
            locked={busy}
            onPress={() => onSave(option.value)}
          />
        ))}
        {canClear ? (
          <SheetRow
            label={i18n.t('CONTACT_PAGE.CLEAR')}
            destructive
            locked={busy}
            onPress={() => onSave('')}
          />
        ) : null}
      </SheetBody>
    );
  }

  return (
    <SheetBody
      title={attribute.attributeDisplayName}
      body={attribute.attributeDescription || undefined}>
      <View style={tailwind.style('px-5')}>
        {type === 'date' ? (
          <View style={tailwind.style('mb-3')}>
            <DateField
              attribute={attribute}
              value={value}
              error={errorText}
              onChange={setValue}
              onBlur={() => {}}
              isLast
            />
          </View>
        ) : (
          <CrmField
            testID="contact-attribute-value"
            label=""
            value={typeof value === 'string' ? value : ''}
            onChangeText={setValue}
            keyboardType={type === 'number' ? 'decimal-pad' : 'default'}
            autoFocus
          />
        )}
        {errorText && type !== 'date' ? (
          <Text
            style={[
              tailwind.style('text-cxs font-inter-normal-20 mb-3'),
              { color: CRM_TONES.error },
            ]}>
            {errorText}
          </Text>
        ) : null}
        <CrmButton
          testID="contact-attribute-save"
          label={i18n.t('SIDE_PANEL.SAVE')}
          busy={busy}
          disabled={!!error || value === saved}
          onPress={() => onSave(empty ? '' : getSavedAttributeValue(attribute, value))}
        />
        {canClear ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => onSave('')}
            style={tailwind.style('h-12 items-center justify-center mt-1')}>
            <Text
              style={[tailwind.style('text-sm font-inter-medium-24'), { color: CRM_TONES.error }]}>
              {i18n.t('CONTACT_PAGE.CLEAR')}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </SheetBody>
  );
};
