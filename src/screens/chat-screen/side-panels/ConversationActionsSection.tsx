import React, { useEffect } from 'react';
import { View } from 'react-native';

import { useChatWindowContext, useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { setActionState } from '@/store/conversation/conversationActionSlice';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectSingleConversation } from '@/store/conversation/conversationSelectedSlice';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';

import { ConversationLabelActions } from '../conversation-actions/components/ConversationLabelActions';
import { ConversationSettingsPanel } from '../conversation-actions/components/ConversationSettingsPanel';

export const ConversationActionsSection = () => {
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const { actionsModalSheetRef } = useRefsContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const teams = useAppSelector(selectAllTeams);
  useEffect(() => {
    dispatch(teamActions.fetchTeams());
  }, [dispatch]);

  if (!conversation) return null;

  const currentTeam = teams.find(team => team.id === conversation.meta?.team?.id) || null;

  const openSheet = (action: 'Assign' | 'TeamAssign' | 'Priority') => {
    dispatch(selectSingleConversation(conversation));
    dispatch(setActionState(action));
    actionsModalSheetRef.current?.present();
  };

  return (
    <View>
      <ConversationSettingsPanel
        assignee={conversation.meta?.assignee || null}
        team={currentTeam}
        priority={conversation.priority || null}
        onChangeAssignee={() => openSheet('Assign')}
        onChangeTeamAssignee={() => openSheet('TeamAssign')}
        onChangePriority={() => openSheet('Priority')}
        bleed
      />
      <View style={{ marginTop: 12 }}>
        <ConversationLabelActions labels={conversation.labels || []} bleed />
      </View>
    </View>
  );
};
