import React from 'react';

import { Icon } from '@/components-next';
import { TeamIcon } from '@/svg-icons';
import { Team } from '@/types';
import i18n from '@/i18n';

import { ConversationActionRow } from './ConversationActionRow';

type TeamPanelProps = {
  team: Team | null;
  onPress: () => void;
};

const TeamPanel = ({ team, onPress }: TeamPanelProps) => {
  const teamName = team ? team.name : i18n.t('CONVERSATION.ACTIONS.TEAM.EMPTY');
  return (
    <ConversationActionRow
      leading={<Icon icon={<TeamIcon />} />}
      title={teamName ?? ''}
      action={i18n.t('CONVERSATION.ACTIONS.TEAM.ASSIGN')}
      onPress={onPress}
      capitalize
      divider
    />
  );
};

export default TeamPanel;
