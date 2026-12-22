import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import {
  contactLocationLabel,
  formatStamp,
  hasContactValue,
} from '@/screens/chat-screen/side-panels/sidePanelLogic';
import type { ContactNote, ContactRecord } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { TrashIcon } from '@/screens/crm/components/crmIcons';
import { CRM_TONES } from '@/screens/crm/components/crmUi';
import { SectionCard } from '@/screens/crm/components/OpportunityParts';
import { contactLabelActions } from '@/store/contact/contactLabelActions';
import { selectContactLabelsByContactId } from '@/store/contact/contactLabelSlice';
import { getContactCustomAttributes } from '@/store/custom-attribute/customAttributeSlice';
import { useTailwind } from '@/theme/useTailwind';
import type { CustomAttribute } from '@/types';
import { openURL } from '@/utils/urlUtils';

import { CopyIcon } from '../components/contactPageIcons';
import { LabelPills } from '../components/LabelPills';
import { EmptyRow, PageRow, RowChevron } from '../components/PageRows';
import { attributeRows, socialLinks } from '../contactPageModel';
import type { LoadState } from '../hooks/useContactPage';

const COPY_SIZE = 18;
const TRASH_SIZE = 18;
const NO_LABELS: string[] = [];

type ContactTabProps = {
  contact: ContactRecord;
  notes: ContactNote[];
  notesState: LoadState;
  onCopy: (value: string) => void;
  onEdit: () => void;
  onAttribute: (attribute: CustomAttribute) => void;
  onAddNote: () => void;
  onRemoveNote: (noteId: number) => void;
  onRetry: () => void;
};

const attributeText = (attribute: CustomAttribute, value: string) => {
  if (attribute.attributeDisplayType !== 'checkbox') return value;
  return i18n.t(`CONVERSATION.REQUIRED_ATTRIBUTES.CHECKBOX.${value === 'true' ? 'YES' : 'NO'}`);
};

export const ContactTab = ({
  contact,
  notes,
  notesState,
  onCopy,
  onEdit,
  onAttribute,
  onAddNote,
  onRemoveNote,
  onRetry,
}: ContactTabProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const dispatch = useAppDispatch();
  const labels = useAppSelector(selectContactLabelsByContactId(contact.id)) ?? NO_LABELS;
  const definitions = useAppSelector(getContactCustomAttributes);
  const attributes = attributeRows(definitions, contact.customAttributes);
  const { additionalAttributes } = contact;

  const fields = [
    { key: 'phone', label: i18n.t('SIDE_PANEL.PHONE'), value: contact.phoneNumber, fixed: true },
    { key: 'email', label: i18n.t('SIDE_PANEL.EMAIL'), value: contact.email, fixed: true },
    {
      key: 'company',
      label: i18n.t('CONTACT_DETAILS.COMPANY'),
      value: additionalAttributes.companyName,
      fixed: true,
    },
    {
      key: 'location',
      label: i18n.t('CONTACT_DETAILS.LOCATION'),
      value: contactLocationLabel(contact),
    },
    { key: 'identifier', label: i18n.t('CONTACT_PAGE.IDENTIFIER'), value: contact.identifier },
    { key: 'bio', label: i18n.t('CONTACT_PAGE.BIO'), value: additionalAttributes.description },
  ].filter(field => field.fixed || hasContactValue(field.value));

  return (
    <View>
      <SectionCard
        title={i18n.t('CONTACT_PAGE.DATA')}
        action={i18n.t('SIDE_PANEL.EDIT')}
        onAction={onEdit}>
        {fields.map((field, index) => {
          const value = hasContactValue(field.value) ? (field.value ?? '') : '';
          return (
            <PageRow
              key={field.key}
              first={index === 0}
              multiline={field.key === 'bio'}
              label={field.label}
              value={value || i18n.t('CONTACT_PAGE.FILL')}
              valueColor={value ? undefined : palette.check}
              accessibilityLabel={
                value ? i18n.t('CONTACT_PAGE.COPY_FIELD', { field: field.label, value }) : undefined
              }
              trailing={value ? <CopyIcon color={palette.subtle} size={COPY_SIZE} /> : null}
              onPress={value ? () => onCopy(value) : onEdit}
            />
          );
        })}
        {socialLinks(additionalAttributes).map(link => (
          <PageRow
            key={link.key}
            label={link.label}
            value={link.url.replace('https://', '')}
            trailing={<RowChevron />}
            onPress={() => void openURL({ URL: link.url })}
          />
        ))}
      </SectionCard>

      <SectionCard plain title={i18n.t('CONTACT_PAGE.CONTACT_LABELS')}>
        <LabelPills
          testID="contact-label-add"
          labels={labels}
          onSave={next =>
            dispatch(
              contactLabelActions.updateContactLabels({ contactId: contact.id, labels: next }),
            ).unwrap()
          }
        />
      </SectionCard>

      {attributes.length ? (
        <SectionCard title={i18n.t('CONTACT_PAGE.ATTRIBUTES')}>
          {attributes.map(({ attribute, value }, index) => (
            <PageRow
              key={attribute.id}
              testID={`contact-attribute-${attribute.attributeKey}`}
              first={index === 0}
              label={attribute.attributeDisplayName}
              value={value ? attributeText(attribute, value) : i18n.t('CONTACT_PAGE.FILL')}
              valueColor={value ? undefined : palette.check}
              trailing={<RowChevron />}
              onPress={() => onAttribute(attribute)}
            />
          ))}
        </SectionCard>
      ) : null}

      <SectionCard
        title={i18n.t('CONTACT_PAGE.NOTES')}
        action={i18n.t('CONTACT_PAGE.ADD_NOTE')}
        onAction={onAddNote}>
        {notesState === 'failed' ? (
          <EmptyRow
            text={i18n.t('CONTACT_PAGE.NOTES_ERROR')}
            action={i18n.t('CONTACT_PAGE.RETRY')}
            onAction={onRetry}
          />
        ) : !notes.length ? (
          <EmptyRow
            text={i18n.t(
              notesState === 'loading' ? 'CONTACT_PAGE.LOADING' : 'CONTACT_PAGE.NOTES_EMPTY',
            )}
          />
        ) : (
          notes.map((note, index) => (
            <View
              key={note.id}
              style={[
                tailwind.style('flex-row mx-3.5 py-3'),
                { borderTopWidth: index === 0 ? 0 : 1, borderTopColor: palette.hairline },
              ]}>
              <View style={tailwind.style('flex-1')}>
                <Text
                  style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.ink }]}>
                  {note.content}
                </Text>
                <Text
                  style={[
                    tailwind.style('text-xs font-inter-normal-20 mt-1.5'),
                    { color: palette.muted },
                  ]}>
                  {[note.user?.name, formatStamp(note.createdAt)].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i18n.t('CONTACT_PAGE.DELETE_NOTE')}
                onPress={() => onRemoveNote(note.id)}
                style={tailwind.style('w-11 h-11 -mr-3 items-center justify-center')}>
                <TrashIcon color={CRM_TONES.error} size={TRASH_SIZE} />
              </Pressable>
            </View>
          ))
        )}
      </SectionCard>
    </View>
  );
};
