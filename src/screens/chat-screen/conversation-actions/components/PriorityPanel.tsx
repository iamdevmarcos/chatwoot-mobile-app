import React from 'react';

import { Icon } from '@/components-next';
import { NoPriorityIcon } from '@/svg-icons';
import { ConversationPriority } from '@/types';
import { getPriorityIcon } from '@/utils/priorityIcon';
import i18n from '@/i18n';

import { ConversationActionRow } from './ConversationActionRow';

type PriorityPanelProps = {
  priority: ConversationPriority;
  onPress: () => void;
};

const priorityAvatar = (priority: ConversationPriority) => {
  const icon = getPriorityIcon(priority);
  if (icon) {
    return <Icon icon={icon} />;
  }
  return <Icon icon={<NoPriorityIcon />} />;
};

const PriorityPanel = ({ priority, onPress }: PriorityPanelProps) => {
  const priorityName = priority ? priority : i18n.t('CONVERSATION.ACTIONS.PRIORITY.EMPTY');
  return (
    <ConversationActionRow
      leading={priorityAvatar(priority)}
      title={priorityName}
      action={i18n.t('CONVERSATION.ACTIONS.PRIORITY.EDIT')}
      onPress={onPress}
      capitalize
      roundedClassName="rounded-b-[13px]"
    />
  );
};

export default PriorityPanel;
