import React, { useMemo } from 'react';

import { useAppSelector } from '@/hooks';
import { ConversationRow } from '@/screens/auth/login-preview/ConversationRow';
import { selectAllLabels } from '@/store/label/labelSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import type { Conversation } from '@/types';

import { conversationToChatsRow } from './conversationToChatsRow';

type ConversationRowContainerProps = {
  conversation: Conversation;
  onLongPress?: () => void;
};

export function ConversationRowContainer({ conversation, onLongPress }: ConversationRowContainerProps) {
  const inbox = useAppSelector(state => selectInboxById(state, conversation.inboxId));
  const allLabels = useAppSelector(selectAllLabels);

  const row = useMemo(() => conversationToChatsRow(conversation, inbox), [conversation, inbox]);

  return <ConversationRow conversation={row} allLabels={allLabels} onLongPress={onLongPress} />;
}