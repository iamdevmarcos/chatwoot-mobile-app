import { useState } from 'react';

import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import {
  snoozeUntilTimestamp,
  type SnoozeUntilOption,
} from '@/screens/chat-screen/conversation-more-actions/moreActionsLogic';
import { useRequiredAttributes } from '@/screens/resolve-attributes/useRequiredAttributes';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation, ConversationStatus } from '@/types';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

export const useConversationStatus = (conversation: Conversation) => {
  const dispatch = useAppDispatch();
  const { hasMissingAttributes, openResolveForm } = useRequiredAttributes();
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const conversationId = conversation.id;

  const change = async (status: ConversationStatus, snoozedUntil: number | null = null) => {
    try {
      await dispatch(
        conversationActions.toggleConversationStatus({
          conversationId,
          payload: { status, snoozed_until: snoozedUntil },
        }),
      ).unwrap();
      showToast({ message: i18n.t('CONVERSATION.STATUS_CHANGE') });
    } catch (error) {
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    }
  };

  const select = (status: ConversationStatus) => {
    if (status === 'snoozed') {
      setSnoozeOpen(true);
      return;
    }
    if (status === conversation.status) return;
    if (status === 'resolved' && hasMissingAttributes(conversation)) {
      openResolveForm({ conversationId });
      return;
    }
    void change(status);
  };

  const snooze = (option: SnoozeUntilOption) => {
    setSnoozeOpen(false);
    void change('snoozed', snoozeUntilTimestamp(option));
  };

  return { select, snooze, snoozeOpen, closeSnooze: () => setSnoozeOpen(false) };
};
