import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { Alert, ImageSourcePropType } from 'react-native';
import { StackActions, useNavigation } from '@react-navigation/native';
import { useIsInDetailPane, useSplitView } from '@/navigation/split/SplitViewContext';
import { useChatWindowContext } from '@/context';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { conversationActions } from '@/store/conversation/conversationActions';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { CONVERSATION_STATUS } from '@/constants';
import { ConversationStatus } from '@/types/common/ConversationStatus';
import { ChatHeader } from './ChatHeader';
import { DashboardList } from './DropdownMenu';
import { SLAStatus } from '@/types/common/SLA';
import { evaluateSLAStatus } from '@/utils/slaUtils';
import { resetSentMessage } from '@/store/conversation/sendMessageSlice';
import { selectCurrentUserAccount } from '@/store/auth/authSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { getChannelIcon } from '@/utils';
import { Channel } from '@/types';
import { useRequiredAttributes } from '@/screens/resolve-attributes/useRequiredAttributes';
import { AiStatusSheet, canSeeAiStatus } from '@/screens/chat-screen/ai-status';
import {
  ConversationSearchSheet,
  SnoozeOptionsSheet,
  TranscriptSheet,
  conversationMoreActionKeys,
  snoozeUntilTimestamp,
  type MoreActionKey,
  type SnoozeUntilOption,
} from '@/screens/chat-screen/conversation-more-actions';

type ChatScreenHeaderProps = {
  name: string;
  imageSrc: ImageSourcePropType;
};

const REFRESH_INTERVAL = 60000;

const MORE_ACTION_IOS_ICON: Record<MoreActionKey, string> = {
  resolve: 'checkmark.circle',
  open: 'arrow.clockwise',
  snooze: 'alarm',
  pending: 'circle.dotted',
  search: 'magnifyingglass',
  mute: 'speaker.slash',
  unmute: 'speaker.wave.1',
  send_transcript: 'square.and.arrow.up',
  delete: 'trash',
};

const moreActionTitle = (key: MoreActionKey, status?: ConversationStatus) => {
  if (key === 'open' && status === CONVERSATION_STATUS.RESOLVED) {
    return i18n.t('CONVERSATION.MORE_ACTIONS.REOPEN');
  }
  return i18n.t(`CONVERSATION.MORE_ACTIONS.${key.toUpperCase()}`);
};

export const ChatHeaderContainer = (props: ChatScreenHeaderProps) => {
  const isInDetailPane = useIsInDetailPane();
  const splitView = useSplitView();
  const { name, imageSrc } = props;
  const navigation = useNavigation();
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const currentAccount = useAppSelector(selectCurrentUserAccount);
  const inboxId = conversation?.inboxId;
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));
  const channelIcon = inbox
    ? getChannelIcon(
        inbox.channelType as Channel,
        inbox.medium || '',
        conversation?.additionalAttributes?.type || '',
      )
    : null;
  const [aiStatusOpen, setAiStatusOpen] = useState(false);
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const { hasMissingAttributes, openResolveForm } = useRequiredAttributes();

  const appliedSla = conversation?.appliedSla;

  const [slaStatus, setSlaStatus] = useState<SLAStatus | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const conversationStatus = conversation?.status;

  const slaEvents = conversation?.slaEvents;

  const updateSlaStatus = useCallback(() => {
    if (!appliedSla) {
      setSlaStatus(null);
      return;
    }
    setSlaStatus(
      evaluateSLAStatus({
        appliedSla,
        chat: {
          status: conversation?.status,
          firstReplyCreatedAt: conversation?.firstReplyCreatedAt,
          waitingSince: conversation?.waitingSince,
        },
        slaEvents,
      }),
    );
  }, [appliedSla, conversation, slaEvents]);

  const { pagerViewIndex } = useChatWindowContext();

  const createTimer = useCallback(() => {
    timerRef.current = setTimeout(() => {
      updateSlaStatus();
      createTimer();
    }, REFRESH_INTERVAL);
  }, [updateSlaStatus]);

  useEffect(() => {
    createTimer();
    updateSlaStatus();
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [createTimer, updateSlaStatus]);

  const handleBackPress = () => {
    dispatch(resetSentMessage());
    if (navigation.canGoBack()) {
      navigation.dispatch(StackActions.pop());
    } else {
      navigation.dispatch(StackActions.replace('Tab'));
    }
  };

  const handleNavigationToContactDetails = () => {
    if (isInDetailPane && splitView) {
      splitView.openContact();
      return;
    }
    const navigateToScreen = StackActions.push('ContactDetails', { conversationId });
    navigation.dispatch(navigateToScreen);
  };

  const changeStatus = async (status: ConversationStatus, snoozedUntil: number | null = null) => {
    if (status === CONVERSATION_STATUS.RESOLVED && hasMissingAttributes(conversation)) {
      openResolveForm({ conversationId });
      return;
    }
    await dispatch(
      conversationActions.toggleConversationStatus({
        conversationId,
        payload: { status, snoozed_until: snoozedUntil },
      }),
    );
    showToast({ message: i18n.t('CONVERSATION.STATUS_CHANGE') });
  };

  const deleteConversation = () => {
    Alert.alert(
      i18n.t('CONVERSATION.DELETE.TITLE', { conversationId }),
      i18n.t('CONVERSATION.DELETE.DESCRIPTION'),
      [
        { text: i18n.t('CONVERSATION.DELETE.CANCEL'), style: 'cancel' },
        {
          text: i18n.t('CONVERSATION.DELETE.CONFIRM'),
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(conversationActions.deleteConversation({ conversationId })).unwrap();
              showToast({ message: i18n.t('CONVERSATION.DELETE.SUCCESS') });
              handleBackPress();
            } catch (error) {
              showRequestFailure(error, i18n.t('CONVERSATION.DELETE.ERROR'));
            }
          },
        },
      ],
    );
  };

  const handleMoreAction = (key: MoreActionKey) => {
    if (key === 'resolve') {
      void changeStatus('resolved');
      return;
    }
    if (key === 'open') {
      void changeStatus('open');
      return;
    }
    if (key === 'pending') {
      void changeStatus('pending');
      return;
    }
    if (key === 'snooze') {
      setSnoozeOpen(true);
      return;
    }
    if (key === 'search') {
      setSearchOpen(true);
      return;
    }
    if (key === 'mute') {
      dispatch(conversationActions.muteConversation({ conversationId }));
      showToast({ message: i18n.t('CONVERSATION.MORE_ACTIONS.MUTED') });
      return;
    }
    if (key === 'unmute') {
      dispatch(conversationActions.unmuteConversation({ conversationId }));
      showToast({ message: i18n.t('CONVERSATION.MORE_ACTIONS.UNMUTED') });
      return;
    }
    if (key === 'send_transcript') {
      setTranscriptOpen(true);
      return;
    }
    deleteConversation();
  };

  const handleSnoozeSelect = (option: SnoozeUntilOption) => {
    setSnoozeOpen(false);
    void changeStatus('snoozed', snoozeUntilTimestamp(option));
  };

  const isAdmin = currentAccount?.role === 'administrator';
  const moreActionKeys = conversationMoreActionKeys({
    status: conversationStatus,
    muted: conversation?.muted,
    isAdmin,
  });

  const dashboardsList = useMemo(
    (): DashboardList[] =>
      moreActionKeys.map(key => ({
        key,
        title: moreActionTitle(key, conversationStatus),
        destructive: key === 'delete',
        iosIcon: MORE_ACTION_IOS_ICON[key],
        onSelect: () => handleMoreAction(key),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [conversationStatus, conversation?.muted, isAdmin],
  );

  const slaType = slaStatus?.type?.toUpperCase();
  const isSlaMissed = !!slaStatus?.isSlaMissed;

  const slaStatusText = () => {
    if (!slaType) return '';
    const label = i18n.t(`SLA.STATUS.${slaType}`, {
      status: i18n.t(`SLA.STATUS.${isSlaMissed ? 'MISSED' : 'DUE'}`),
    });
    return slaStatus?.threshold ? `${label}: ${slaStatus.threshold}` : label;
  };
  const showAiStatus = canSeeAiStatus(inbox?.aiStatus);

  return (
    <>
      <ChatHeader
        name={name}
        imageSrc={imageSrc}
        showDetailsRow={pagerViewIndex === 0}
        inboxName={inbox?.name}
        channelIcon={channelIcon}
        dashboardsList={dashboardsList}
        isSlaMissed={isSlaMissed}
        hasSla={!!appliedSla && !!slaType}
        slaType={slaType}
        slaEvents={slaEvents}
        statusText={slaStatusText()}
        slaTime={slaStatus?.threshold}
        onBackPress={isInDetailPane && splitView ? splitView.closeConversation : handleBackPress}
        onContactDetailsPress={handleNavigationToContactDetails}
        showAiStatus={showAiStatus}
        onOpenAiStatus={() => setAiStatusOpen(true)}
      />
      {showAiStatus ? (
        <AiStatusSheet
          conversationId={conversationId}
          inboxId={inboxId}
          visible={aiStatusOpen}
          onClose={() => setAiStatusOpen(false)}
        />
      ) : null}
      <SnoozeOptionsSheet
        visible={snoozeOpen}
        onClose={() => setSnoozeOpen(false)}
        onSelect={handleSnoozeSelect}
      />
      <ConversationSearchSheet
        conversationId={conversationId}
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
      />
      <TranscriptSheet
        conversation={conversation}
        visible={transcriptOpen}
        onClose={() => setTranscriptOpen(false)}
      />
    </>
  );
};
