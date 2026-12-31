import { useCallback } from 'react';

import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { useRequiredAttributes } from '@/screens/resolve-attributes/useRequiredAttributes';
import { conversationActions } from '@/store/conversation/conversationActions';
import type { Conversation, ConversationStatus } from '@/types';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

export type StatusChange = 'changed' | 'needs-attributes' | 'failed';

export function useStatusChange() {
  const dispatch = useAppDispatch();
  const { hasMissingAttributes, openResolveForm } = useRequiredAttributes();

  return useCallback(
    async (
      conversation: Conversation,
      status: ConversationStatus,
      snoozedUntil: number | null = null,
    ): Promise<StatusChange> => {
      const conversationId = conversation.id;
      if (status === 'resolved' && hasMissingAttributes(conversation)) {
        openResolveForm({ conversationId });
        return 'needs-attributes';
      }
      try {
        await dispatch(
          conversationActions.toggleConversationStatus({
            conversationId,
            payload: { status, snoozed_until: snoozedUntil },
          }),
        ).unwrap();
        showToast({ message: i18n.t('CONVERSATION.STATUS_CHANGE') });
        return 'changed';
      } catch (error) {
        showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
        return 'failed';
      }
    },
    [dispatch, hasMissingAttributes, openResolveForm],
  );
}
