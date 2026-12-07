import React from 'react';

import { Avatar, Icon } from '@/components-next';
import { UnassignedIcon } from '@/svg-icons';
import { Agent } from '@/types';
import i18n from '@/i18n';

import { ConversationActionRow } from './ConversationActionRow';

type AssigneePanelProps = {
  assignee: Agent | null;
  onPress: () => void;
};

const assigneeAvatar = (assignee: Agent | null) => {
  if (assignee) {
    return (
      <Avatar
        size="md"
        src={assignee.thumbnail ? { uri: assignee.thumbnail } : undefined}
        name={assignee.name || ''}
      />
    );
  }
  return <Icon icon={<UnassignedIcon />} />;
};

const AssigneePanel = ({ assignee, onPress }: AssigneePanelProps) => {
  const assigneeName = assignee ? assignee.name : i18n.t('CONVERSATION.ACTIONS.ASSIGNEE.EMPTY');
  const assigneeActionText = assignee
    ? i18n.t('CONVERSATION.ACTIONS.ASSIGNEE.EDIT')
    : i18n.t('CONVERSATION.ACTIONS.ASSIGNEE.ASSIGN');
  return (
    <ConversationActionRow
      leading={assigneeAvatar(assignee)}
      title={assigneeName ?? ''}
      action={assigneeActionText}
      onPress={onPress}
      divider
      roundedClassName="rounded-t-[13px]"
    />
  );
};

export default AssigneePanel;
