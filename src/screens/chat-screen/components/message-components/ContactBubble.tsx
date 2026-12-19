import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Avatar } from '@/components-next';
import { useChatWindowContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { addContact } from '@/store/contact/contactSlice';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import type { ImageMetadata, Message } from '@/types';
import { unixTimestampToReadableTime } from '@/utils';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

import { DeliveryStatus } from './DeliveryStatus';
import {
  canSaveSharedContact,
  saveSharedContact,
  sharedContactFromAttachment,
} from './contactCard';

type ContactBubbleProps = {
  attachment: ImageMetadata;
  item: Message;
  showMeta: boolean;
};

export const ContactBubble = ({ attachment, item, showMeta }: ContactBubbleProps) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const channel = useAppSelector(state => {
    const conversation = selectConversationById(state, conversationId);
    return conversation?.channel || conversation?.meta?.channel;
  });
  const shared = sharedContactFromAttachment(attachment);
  const [saving, setSaving] = useState(false);
  const canSave = canSaveSharedContact(shared.phone);

  const onSave = async () => {
    if (saving || !canSave) {
      return;
    }
    setSaving(true);
    try {
      const result = await saveSharedContact(shared);
      dispatch(addContact(result.contact));
      if (result.created) {
        showToast({ message: i18n.t('CONVERSATION.SAVE_CONTACT_SUCCESS') });
      }
      navigation.dispatch(StackActions.push('ContactDetails', { contactId: result.contact.id }));
    } catch (error) {
      showRequestFailure(error, i18n.t('CONVERSATION.SAVE_CONTACT_ERROR'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ width: 272 }}>
      <View style={tailwind.style('flex-row items-center gap-2 px-2.5 py-2')}>
        <Avatar
          size="2xl"
          name={shared.name}
          src={shared.avatarUrl ? { uri: shared.avatarUrl } : undefined}
        />
        <View style={tailwind.style('min-w-0 flex-1')}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('text-[15px] leading-[18px] font-inter-medium-24 text-gray-950'),
              { letterSpacing: -0.2 },
            ]}>
            {shared.name}
          </Text>
          <View style={tailwind.style('mt-0.5 flex-row items-end')}>
            <Text
              numberOfLines={1}
              style={tailwind.style(
                'min-w-0 flex-1 text-[13px] leading-[16px] font-inter-normal-20 text-gray-700',
              )}>
              {shared.phone}
            </Text>
            {showMeta ? (
              <View style={tailwind.style('ml-2 flex-row items-center')}>
                <Text
                  style={tailwind.style(
                    'text-[11px] leading-[14px] font-inter-normal-20 text-gray-700 pr-0.5',
                  )}>
                  {unixTimestampToReadableTime(item.createdAt)}
                </Text>
                <DeliveryStatus
                  isPrivate={item.private}
                  status={item.status}
                  messageType={item.messageType}
                  channel={channel}
                  sourceId={item.sourceId}
                  errorMessage={item.contentAttributes?.externalError || ''}
                  deliveredColor="text-gray-700"
                  sentColor="text-gray-700"
                />
              </View>
            ) : null}
          </View>
        </View>
      </View>
      {canSave ? (
        <Pressable
          onPress={onSave}
          disabled={saving}
          style={tailwind.style('border-t border-t-blackA-A6 py-2.5', saving ? 'opacity-50' : '')}>
          <Text
            style={tailwind.style(
              'text-center text-[15px] leading-[18px] font-inter-medium-24 text-green-800',
            )}>
            {i18n.t('CONVERSATION.SAVE_CONTACT')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};
