import React from 'react';
import { View } from 'react-native';

import i18n from '@/i18n';
import { SectionCard } from '@/screens/crm/components/OpportunityParts';
import type { Conversation } from '@/types';

import { ContactConversationCard } from '../components/ContactConversationCard';
import { EmptyRow } from '../components/PageRows';
import type { LoadState } from '../hooks/useContactPage';

type ConversationsTabProps = {
  current: Conversation | null;
  others: Conversation[];
  state: LoadState;
  onOpen: (conversationId: number) => void;
  onRetry: () => void;
};

export const ConversationsTab = ({
  current,
  others,
  state,
  onOpen,
  onRetry,
}: ConversationsTabProps) => {
  const title = i18n.t(current ? 'CONTACT_PAGE.PREVIOUS' : 'CONTACT_PAGE.ALL');
  return (
    <View>
      {current ? (
        <SectionCard plain title={i18n.t('CONTACT_PAGE.CURRENT')}>
          <ContactConversationCard
            current
            conversation={current}
            onPress={() => onOpen(current.id)}
          />
        </SectionCard>
      ) : null}
      {others.length ? (
        <SectionCard plain title={title}>
          {others.map(conversation => (
            <ContactConversationCard
              key={conversation.id}
              conversation={conversation}
              onPress={() => onOpen(conversation.id)}
            />
          ))}
        </SectionCard>
      ) : (
        <SectionCard title={title}>
          {state === 'failed' ? (
            <EmptyRow
              text={i18n.t('CONTACT_PAGE.CONVERSATIONS_ERROR')}
              action={i18n.t('CONTACT_PAGE.RETRY')}
              onAction={onRetry}
            />
          ) : (
            <EmptyRow
              text={i18n.t(
                state === 'loading'
                  ? 'CONTACT_PAGE.LOADING'
                  : current
                    ? 'SIDE_PANEL.PREVIOUS_EMPTY'
                    : 'CONTACT_PAGE.CONVERSATIONS_EMPTY',
              )}
            />
          )}
        </SectionCard>
      )}
    </View>
  );
};
