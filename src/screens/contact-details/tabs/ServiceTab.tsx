import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components-next';
import { Sheet } from '@/components-next/common/sheet/Sheet';
import { useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { MacrosList } from '@/screens/chat-screen/components/macros/MacrosList';
import { UpdateParticipant } from '@/screens/chat-screen/conversation-actions/components/UpdateParticipant';
import { SnoozeOptionsSheet } from '@/screens/chat-screen/conversation-more-actions/SnoozeOptionsSheet';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { ChevronDownIcon } from '@/screens/crm/components/crmIcons';
import { SectionCard } from '@/screens/crm/components/OpportunityParts';
import { assignableAgentActions } from '@/store/assignable-agent/assignableAgentActions';
import { conversationParticipantActions } from '@/store/conversation-participant/conversationParticipantActions';
import { selectConversationParticipantsByConversationId } from '@/store/conversation-participant/conversationParticipantSelectors';
import { setActionState } from '@/store/conversation/conversationActionSlice';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectSingleConversation } from '@/store/conversation/conversationSelectedSlice';
import { getConversationCustomAttributes } from '@/store/custom-attribute/customAttributeSlice';
import { macroActions } from '@/store/macro/macroActions';
import { teamActions } from '@/store/team/teamActions';
import type { Conversation } from '@/types';

import { InfoIcon, MacroIcon } from '../components/contactPageIcons';
import { LabelPills } from '../components/LabelPills';
import { PageRow, RowChevron } from '../components/PageRows';
import { ParticipantsCard } from '../components/ParticipantsCard';
import { StatusPills } from '../components/StatusPills';
import { attributeRows, conversationInfo } from '../contactPageModel';
import { useConversationStatus } from '../hooks/useConversationStatus';

const PARTICIPANTS_SHEET_HEIGHT = 400;
const CHEVRON_SIZE = 18;

type AssignmentAction = 'Assign' | 'TeamAssign' | 'Priority';

export const ServiceTab = ({
  conversation,
  onCopy,
}: {
  conversation: Conversation;
  onCopy: (value: string) => void;
}) => {
  const palette = useChatsPalette();
  const dispatch = useAppDispatch();
  const { actionsModalSheetRef, updateParticipantSheetRef, macrosListSheetRef } = useRefsContext();
  const [infoOpen, setInfoOpen] = useState(false);
  const status = useConversationStatus(conversation);
  const participants = useAppSelector(state =>
    selectConversationParticipantsByConversationId(state, conversation.id),
  );
  const conversationAttributes = useAppSelector(getConversationCustomAttributes);
  const { assignee, team } = conversation.meta ?? {};
  const { id: conversationId, inboxId, priority } = conversation;

  useEffect(() => {
    dispatch(teamActions.fetchTeams());
    dispatch(macroActions.fetchMacros());
    dispatch(conversationParticipantActions.index({ conversationId }));
    dispatch(assignableAgentActions.fetchAgents({ inboxIds: [inboxId] }));
  }, [conversationId, dispatch, inboxId]);

  const openAssignment = (action: AssignmentAction) => {
    dispatch(selectSingleConversation(conversation));
    dispatch(setActionState(action));
    actionsModalSheetRef.current?.present();
  };

  const openParticipants = () => {
    dispatch(selectSingleConversation(conversation));
    updateParticipantSheetRef.current?.present();
  };

  const infoRows = [
    ...conversationInfo(conversation).map(row => ({
      key: row.labelKey,
      label: i18n.t(row.labelKey),
      value: row.value,
    })),
    ...attributeRows(conversationAttributes, conversation.customAttributes)
      .filter(row => row.value)
      .map(row => ({
        key: row.attribute.attributeKey,
        label: row.attribute.attributeDisplayName,
        value: row.value,
      })),
  ];

  return (
    <View>
      <SectionCard plain title={i18n.t('CONTACT_PAGE.CONVERSATION_STATUS')}>
        <StatusPills status={conversation.status} onSelect={status.select} />
      </SectionCard>

      <SectionCard title={i18n.t('CONTACT_PAGE.TABS.SERVICE')}>
        <PageRow
          first
          testID="contact-assignee"
          label={i18n.t('CONTACT_PAGE.AGENT')}
          value={assignee?.name || i18n.t('CONTACT_PAGE.NO_AGENT')}
          valueColor={assignee?.name ? undefined : palette.muted}
          icon={
            assignee?.name ? (
              <Avatar
                src={assignee.thumbnail ? { uri: assignee.thumbnail } : undefined}
                name={assignee.name}
                size="lg"
              />
            ) : undefined
          }
          trailing={<RowChevron />}
          onPress={() => openAssignment('Assign')}
        />
        <PageRow
          testID="contact-team"
          label={i18n.t('CONTACT_PAGE.TEAM')}
          value={team?.name || i18n.t('CONTACT_PAGE.NO_TEAM')}
          valueColor={team?.name ? undefined : palette.muted}
          trailing={<RowChevron />}
          onPress={() => openAssignment('TeamAssign')}
        />
        <PageRow
          testID="contact-priority"
          label={i18n.t('CONVERSATION.PRIORITY.TITLE')}
          value={i18n.t(`CONVERSATION.PRIORITY.OPTIONS.${(priority ?? 'none').toUpperCase()}`)}
          valueColor={priority ? undefined : palette.muted}
          trailing={<RowChevron />}
          onPress={() => openAssignment('Priority')}
        />
      </SectionCard>

      <SectionCard plain title={i18n.t('CONTACT_PAGE.CONVERSATION_LABELS')}>
        <LabelPills
          testID="conversation-label-add"
          labels={conversation.labels}
          onSave={labels =>
            dispatch(
              conversationActions.addOrUpdateConversationLabels({ conversationId, labels }),
            ).unwrap()
          }
        />
      </SectionCard>

      <SectionCard
        title={i18n.t('CONTACT_PAGE.PARTICIPANTS')}
        action={i18n.t('CONTACT_PAGE.ADD')}
        onAction={openParticipants}>
        <ParticipantsCard conversationId={conversationId} participants={participants} />
      </SectionCard>

      <SectionCard title={i18n.t('SIDE_PANEL.MORE')}>
        <PageRow
          first
          testID="contact-macros"
          value={i18n.t('SIDE_PANEL.MACROS')}
          icon={<MacroIcon color={palette.ink} />}
          trailing={<RowChevron />}
          onPress={() => macrosListSheetRef.current?.present()}
        />
        <PageRow
          testID="contact-conversation-info"
          value={i18n.t('SIDE_PANEL.CONVERSATION_INFO')}
          icon={<InfoIcon color={palette.ink} />}
          trailing={
            <View style={{ transform: [{ rotate: infoOpen ? '180deg' : '0deg' }] }}>
              <ChevronDownIcon color={palette.subtle} size={CHEVRON_SIZE} />
            </View>
          }
          onPress={() => setInfoOpen(open => !open)}
        />
        {infoOpen
          ? infoRows.map(row => (
              <PageRow
                key={row.key}
                multiline
                label={row.label}
                value={row.value}
                onPress={() => onCopy(row.value)}
              />
            ))
          : null}
      </SectionCard>

      <SnoozeOptionsSheet
        visible={status.snoozeOpen}
        onClose={status.closeSnooze}
        onSelect={status.snooze}
      />
      <Sheet ref={updateParticipantSheetRef} height={PARTICIPANTS_SHEET_HEIGHT} scrollable>
        <UpdateParticipant activeConversationParticipants={participants} />
      </Sheet>
      <MacrosList conversationId={conversationId} />
    </View>
  );
};
