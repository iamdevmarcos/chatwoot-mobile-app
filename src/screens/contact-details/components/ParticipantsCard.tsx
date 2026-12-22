import React, { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components-next';
import { CONVERSATION_EVENTS } from '@/constants/analyticsEvents';
import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { CloseIcon } from '@/screens/crm/components/crmIcons';
import { conversationParticipantActions } from '@/store/conversation-participant/conversationParticipantActions';
import { useTailwind } from '@/theme/useTailwind';
import type { Agent } from '@/types';
import AnalyticsHelper from '@/utils/analyticsUtils';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

import { EmptyRow, PageRow } from './PageRows';

const REMOVE_ICON_SIZE = 18;

type ParticipantsCardProps = {
  conversationId: number;
  participants?: Agent[];
};

export const ParticipantsCard = ({ conversationId, participants }: ParticipantsCardProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const dispatch = useAppDispatch();
  const [removing, setRemoving] = useState(false);

  const remove = async (agent: Agent) => {
    if (removing || !participants) return;
    setRemoving(true);
    const userIds = participants.filter(item => item.id !== agent.id).map(item => item.id);
    try {
      await dispatch(conversationParticipantActions.update({ conversationId, userIds })).unwrap();
      AnalyticsHelper.track(CONVERSATION_EVENTS.PARTICIPANT_CHANGED);
      showToast({ message: i18n.t('CONVERSATION.PARTICIPANT_CHANGE') });
    } catch (error) {
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    } finally {
      setRemoving(false);
    }
  };

  if (!participants?.length) {
    return <EmptyRow text={i18n.t('CONVERSATION_PARTICIPANTS.NO_PARTICIPANTS_TEXT')} />;
  }

  return (
    <View>
      {participants.map((agent, index) => (
        <PageRow
          key={agent.id}
          first={index === 0}
          value={agent.name ?? ''}
          icon={
            <Avatar
              src={agent.thumbnail ? { uri: agent.thumbnail } : undefined}
              name={agent.name ?? ''}
              size="lg"
            />
          }
          trailing={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t('CONTACT_PAGE.REMOVE_PARTICIPANT', {
                name: agent.name ?? '',
              })}
              disabled={removing}
              onPress={() => void remove(agent)}
              style={[
                tailwind.style('w-11 h-11 -mr-3 items-center justify-center'),
                { opacity: removing ? 0.4 : 1 },
              ]}>
              <CloseIcon color={palette.subtle} size={REMOVE_ICON_SIZE} />
            </Pressable>
          }
        />
      ))}
    </View>
  );
};
