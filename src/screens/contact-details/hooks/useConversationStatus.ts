import { useState } from 'react';

import {
  snoozeUntilTimestamp,
  type SnoozeUntilOption,
} from '@/screens/chat-screen/conversation-more-actions/moreActionsLogic';
import { useStatusChange } from '@/screens/conversations/hooks/useStatusChange';
import type { Conversation, ConversationStatus } from '@/types';

export const useConversationStatus = (conversation: Conversation) => {
  const changeStatus = useStatusChange();
  const [snoozeOpen, setSnoozeOpen] = useState(false);

  const select = (status: ConversationStatus) => {
    if (status === 'snoozed') {
      setSnoozeOpen(true);
      return;
    }
    if (status === conversation.status) return;
    void changeStatus(conversation, status);
  };

  const snooze = (option: SnoozeUntilOption) => {
    setSnoozeOpen(false);
    void changeStatus(conversation, 'snoozed', snoozeUntilTimestamp(option));
  };

  return { select, snooze, snoozeOpen, closeSnooze: () => setSnoozeOpen(false) };
};
