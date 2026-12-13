import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { Agent, ConversationPriority, Team } from '@/types';
import AssigneePanel from './AssigneePanel';
import TeamPanel from './TeamPanel';
import PriorityPanel from './PriorityPanel';
import { IOS_DESIGN } from '@/utils';
import { useIsInDetailPane } from '@/navigation/split/SplitViewContext';

type ConversationSettingsPanelProps = {
  priority: ConversationPriority;
  team: Team | null;
  assignee: Agent | null;
  onChangeAssignee: () => void;
  onChangeTeamAssignee: () => void;
  onChangePriority: () => void;
  bleed?: boolean;
};

export const ConversationSettingsPanel = ({
  assignee,
  team,
  priority,
  onChangeAssignee,
  onChangeTeamAssignee,
  onChangePriority,
  bleed = false,
}: ConversationSettingsPanelProps) => {
  const tailwind = useTailwind();
  const isInPane = useIsInDetailPane() || IOS_DESIGN;
  return (
    <Animated.View
      style={[
        tailwind.style(bleed ? 'bg-white' : 'rounded-[13px] mx-4 bg-white'),
        isInPane || bleed ? null : styles.listShadow,
      ]}>
      <AssigneePanel assignee={assignee} onPress={onChangeAssignee} />
      <TeamPanel team={team} onPress={onChangeTeamAssignee} />
      <PriorityPanel priority={priority} onPress={onChangePriority} />
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  listShadow:
    Platform.select({
      ios: {
        shadowColor: '#00000040',
        shadowOffset: { width: 0, height: 0.15 },
        shadowRadius: 2,
        shadowOpacity: 0.35,
        elevation: 2,
      },
      android: {
        elevation: 4,
      },
    }) || {}, // Add fallback empty object
});
