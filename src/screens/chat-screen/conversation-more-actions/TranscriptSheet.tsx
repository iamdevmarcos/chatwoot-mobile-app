import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BottomSheetHeader } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation } from '@/types';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import { useTailwind } from '@/theme/useTailwind';

import { isValidTranscriptEmail } from './moreActionsLogic';

type TranscriptTarget = 'contact' | 'assignee' | 'other';

type TranscriptSheetProps = {
  conversation: Conversation | undefined;
  visible: boolean;
  onClose: () => void;
};

export const TranscriptSheet = ({ conversation, visible, onClose }: TranscriptSheetProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const sheetRef = useRef<SheetRef>(null);
  const [target, setTarget] = useState<TranscriptTarget | null>(null);
  const [otherEmail, setOtherEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const contactEmail = conversation?.meta?.sender?.email || '';
  const assigneeEmail = conversation?.meta?.assignee?.email || '';

  useEffect(() => {
    if (visible) {
      setTarget(null);
      setOtherEmail('');
      sheetRef.current?.present();
      return;
    }
    sheetRef.current?.dismiss();
  }, [visible]);

  const selectedEmail = useMemo(() => {
    if (target === 'contact') return contactEmail;
    if (target === 'assignee') return assigneeEmail;
    if (target === 'other') return otherEmail.trim();
    return '';
  }, [assigneeEmail, contactEmail, otherEmail, target]);

  const canSubmit =
    !!conversation &&
    !!target &&
    (target !== 'other' ? !!selectedEmail : isValidTranscriptEmail(otherEmail)) &&
    !submitting;

  const submit = async () => {
    if (!conversation || !canSubmit) return;
    setSubmitting(true);
    try {
      await dispatch(
        conversationActions.sendEmailTranscript({
          conversationId: conversation.id,
          email: selectedEmail,
        }),
      ).unwrap();
      showToast({ message: i18n.t('CONVERSATION.TRANSCRIPT.SUCCESS') });
      onClose();
    } catch (error) {
      showRequestFailure(error, i18n.t('CONVERSATION.TRANSCRIPT.ERROR'));
    } finally {
      setSubmitting(false);
    }
  };

  const option = (value: TranscriptTarget, label: string) => (
    <Pressable
      key={value}
      onPress={() => setTarget(value)}
      style={tailwind.style('flex-row items-center gap-2 py-2.5')}>
      <View
        style={tailwind.style(
          'h-5 w-5 rounded-full border border-gray-700 items-center justify-center',
        )}>
        {target === value ? (
          <View style={tailwind.style('h-2.5 w-2.5 rounded-full bg-gray-950')} />
        ) : null}
      </View>
      <Animated.Text style={tailwind.style('flex-1 text-[15px] text-gray-950')}>
        {label}
      </Animated.Text>
    </Pressable>
  );

  return (
    <Sheet ref={sheetRef} autoSize onDismiss={onClose}>
      <BottomSheetHeader headerText={i18n.t('CONVERSATION.TRANSCRIPT.TITLE')} />
      <View style={tailwind.style('px-4 pb-4 pt-2')}>
        <Animated.Text style={tailwind.style('text-[13px] text-gray-700 mb-2')}>
          {i18n.t('CONVERSATION.TRANSCRIPT.DESC')}
        </Animated.Text>
        {contactEmail ? option('contact', i18n.t('CONVERSATION.TRANSCRIPT.TO_CONTACT')) : null}
        {assigneeEmail ? option('assignee', i18n.t('CONVERSATION.TRANSCRIPT.TO_ASSIGNEE')) : null}
        {option('other', i18n.t('CONVERSATION.TRANSCRIPT.TO_OTHER'))}
        {target === 'other' ? (
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            value={otherEmail}
            onChangeText={setOtherEmail}
            placeholder={i18n.t('CONVERSATION.TRANSCRIPT.EMAIL_PLACEHOLDER')}
            style={tailwind.style('h-10 px-3 mt-1 rounded-lg bg-gray-100 text-gray-950')}
          />
        ) : null}
        <Pressable
          disabled={!canSubmit}
          onPress={submit}
          style={tailwind.style(
            'mt-4 h-11 rounded-xl items-center justify-center',
            canSubmit ? 'bg-gray-950' : 'bg-gray-200',
          )}>
          <Animated.Text
            style={tailwind.style(
              'text-[15px] font-inter-medium-24',
              canSubmit ? 'text-white' : 'text-gray-700',
            )}>
            {i18n.t('CONVERSATION.TRANSCRIPT.SEND')}
          </Animated.Text>
        </Pressable>
      </View>
    </Sheet>
  );
};
