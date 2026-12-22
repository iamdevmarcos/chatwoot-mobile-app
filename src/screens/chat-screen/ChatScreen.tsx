import { useTailwind } from '@/theme/useTailwind';
import { useEffect, useRef } from 'react';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { SlaPillVisibilityContext } from './SlaPillVisibility';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { ChatHeaderContainer } from './components';

import { ReplyBoxContainer } from './components';
import { MessagesListContainer } from './components';
import { ChatWindowProvider, useChatWindowContext } from '@/context';
import { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';
import {
  selectConversationById,
  selectConversationFetching,
  selectConversationError,
} from '@/store/conversation/conversationSelectors';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectCurrentUserAccountId } from '@/store/auth/authSelectors';

import { notificationActions } from '@/store/notification/notificationAction';
import { MarkAsReadPayload } from '@/store/notification/notificationTypes';
import { PrimaryActorType } from '@/types/Notification';
import { assignableAgentActions } from '@/store/assignable-agent/assignableAgentActions';
import ActionBottomSheet from '@/navigation/tabs/ActionBottomSheet';
import { conversationActions } from '@/store/conversation/conversationActions';
import { TAB_BAR_HEIGHT } from '@/constants';
import { ErrorIcon } from '@/svg-icons';
import { Button, MessageListSkeleton } from '@/components-next';
import { Pressable, View } from 'react-native';
import i18n from '@/i18n';
import { StackActions, useNavigation } from '@react-navigation/native';
import { MacrosList } from './components/macros/MacrosList';
import { WhatsAppTemplatesList } from './components/whatsapp-templates';
import { macroActions } from '@/store/macro/macroActions';
import { useIsInDetailPane, useSplitView } from '@/navigation/split/SplitViewContext';
import { IOS_DESIGN, useIsSplitLayout, useSideTabBarLayout } from '@/utils';
import { handOffToSplitView } from '@/navigation/split/splitHandoff';
import { SideToolbarProvider } from '@/context';
import { SideToolbarSlot } from '@/navigation/tabs/SideToolbarSlot';
import { ChatWallpaper, chatPaperColor } from '@/screens/auth/login-preview/ChatWallpaper';
import { PaneErrorState } from './PaneErrorState';
import { useFloatingHeaderInset } from './useFloatingHeaderInset';
import { ConversationSidePanels } from './side-panels/ConversationSidePanels';

export const ChatWindow = (props: ChatScreenProps) => {
  const tailwind = useTailwind();
  return (
    <Animated.View style={tailwind.style('flex-1')}>
      <MessagesListContainer />
      <ReplyBoxContainer />
      <MacrosList conversationId={props.route.params.conversationId} />
      <WhatsAppTemplatesList conversationId={props.route.params.conversationId} />
    </Animated.View>
  );
};

type ChatScreenProps = NativeStackScreenProps<TabBarExcludedScreenParamList, 'ChatScreen'>;

const ChatScreenWrapper = (props: ChatScreenProps) => {
  const dispatch = useAppDispatch();
  const slaPillVisibility = useSharedValue(1);
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));

  const { meta: { sender: { name = '', thumbnail = '' } = {} } = {} } = conversation || {};
  const { inboxId } = conversation || {};

  useEffect(() => {
    const inboxIds = inboxId ? [inboxId] : [];
    if (inboxIds.length > 0) {
      dispatch(assignableAgentActions.fetchAgents({ inboxIds }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inboxId]);

  const tailwind = useTailwind();

  return (
    <SlaPillVisibilityContext.Provider value={slaPillVisibility}>
      <Animated.View style={tailwind.style('flex-1')}>
        <ChatHeaderContainer name={name || ''} imageSrc={{ uri: thumbnail || '' }} />
        <ChatWindow {...props} />
        <ConversationSidePanels />
      </Animated.View>
    </SlaPillVisibilityContext.Provider>
  );
};

const ChatScreen = (props: ChatScreenProps) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const isInDetailPane = useIsInDetailPane();
  const splitView = useSplitView();
  const sideTabBar = useSideTabBarLayout();
  const paneTopMargin = sideTabBar?.contentTopPadding ?? 0;
  const headerFloats = useFloatingHeaderInset() > 0;
  const { conversationId, primaryActorId, primaryActorType } = props.route.params;
  const dispatch = useAppDispatch();

  const conversationFetching = useAppSelector(state => selectConversationFetching(state));
  const conversationError = useAppSelector(state => selectConversationError(state));
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const accountId = useAppSelector(selectCurrentUserAccountId);

  const fetchConversation = () => {
    dispatch(conversationActions.fetchConversation(conversationId));
  };

  // Refetch when the conversation or account changes, since a push can reuse this
  // screen with new params instead of remounting.
  useEffect(() => {
    if (!conversation) {
      fetchConversation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, accountId]);

  useEffect(() => {
    dispatch(macroActions.fetchMacros());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountId]);

  useEffect(() => {
    if (primaryActorId && primaryActorType) {
      const payload: MarkAsReadPayload = {
        primaryActorId,
        primaryActorType: primaryActorType as PrimaryActorType,
      };
      dispatch(notificationActions.markAsRead(payload));
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryActorId, primaryActorType]);

  // Unfolding hands chat to split view.
  const isSplitLayout = useIsSplitLayout();
  const wasSplitLayout = useRef(isSplitLayout);
  useEffect(() => {
    const unfolded = !wasSplitLayout.current && isSplitLayout;
    wasSplitLayout.current = isSplitLayout;
    if (!unfolded || isInDetailPane || !navigation.isFocused()) return;
    handOffToSplitView(conversationId);
    // Pop next frame; option applies later.
    navigation.setOptions({ animation: 'none' });
    requestAnimationFrame(() => {
      if (navigation.canGoBack()) navigation.dispatch(StackActions.pop());
    });
  }, [isSplitLayout, conversationId, isInDetailPane, navigation]);

  const handleBackPress = () => {
    if (navigation.canGoBack()) {
      navigation.dispatch(StackActions.pop());
    } else {
      navigation.dispatch(StackActions.replace('Tab'));
    }
  };

  if (conversation) {
    const { messageId } = props.route.params;
    const paper = chatPaperColor(tailwind.isDark);
    const phoneEdges: Edge[] = headerFloats ? ['left', 'right'] : ['top', 'left', 'right'];
    const screen = (
      <View style={{ flex: 1, backgroundColor: paper }}>
        <ChatWallpaper />
        <SafeAreaView
          edges={isInDetailPane ? ['top'] : phoneEdges}
          style={{ flex: 1, backgroundColor: 'transparent' }}>
          {isInDetailPane || sideTabBar ? (
            <Animated.View style={{ height: paneTopMargin }} />
          ) : null}
          {/* Remount the chat subtree when the conversation or account changes so its
            account-scoped data (agents, teams, participants, canned responses) refetches. */}
          <ChatWindowProvider
            key={`${accountId}-${conversationId}`}
            conversationId={conversationId}
            messageId={messageId}>
            <ChatScreenWrapper {...props} />
          </ChatWindowProvider>
          <ActionBottomSheet />
        </SafeAreaView>
      </View>
    );
    if (!isInDetailPane && sideTabBar) {
      return (
        <SideToolbarProvider>
          <Animated.View style={tailwind.style('flex-1')}>
            {screen}
            <SideToolbarSlot />
          </Animated.View>
        </SideToolbarProvider>
      );
    }
    return screen;
  }

  if (conversationFetching) {
    const paper = chatPaperColor(tailwind.isDark);
    return (
      <View style={{ flex: 1, backgroundColor: paper }}>
        <ChatWallpaper />
        <SafeAreaView
          edges={['top', 'left', 'right']}
          style={{ flex: 1, backgroundColor: 'transparent' }}>
          <MessageListSkeleton />
        </SafeAreaView>
      </View>
    );
  }

  if ((conversationError || !conversation) && isInDetailPane) {
    return (
      <PaneErrorState
        title={conversationError || i18n.t('CONVERSATION.NOT_FOUND.TITLE')}
        onRetry={fetchConversation}
        onClose={() => splitView?.closeConversation()}
      />
    );
  }

  if ((conversationError || !conversation) && IOS_DESIGN) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
        <PaneErrorState
          title={conversationError || i18n.t('CONVERSATION.NOT_FOUND.TITLE')}
          onRetry={fetchConversation}
          onClose={handleBackPress}
        />
      </SafeAreaView>
    );
  }

  if (conversationError || !conversation) {
    return (
      <SafeAreaView
        edges={isInDetailPane ? ['top'] : ['top', 'left', 'right']}
        style={tailwind.style('flex-1 bg-white')}>
        <Animated.View
          style={tailwind.style(
            'flex-1 items-center justify-center gap-8 px-4',
            `pb-[${TAB_BAR_HEIGHT}px]`,
          )}>
          <ErrorIcon />
          <Animated.View style={tailwind.style('flex items-center justify-center gap-4')}>
            <Animated.Text
              style={tailwind.style(
                'text-2xl font-inter-420-20 text-gray-950 font-inter-semibold-20',
              )}>
              {conversationError || i18n.t('CONVERSATION.NOT_FOUND.TITLE')}
            </Animated.Text>
            <Animated.Text
              style={tailwind.style(
                'font-inter-normal-20 font-base leading-[18px] tracking-[0.32px] text-gray-950 text-center',
              )}>
              {i18n.t('CONVERSATION.NOT_FOUND.DESCRIPTION')}
            </Animated.Text>
          </Animated.View>
          <Animated.View style={tailwind.style('gap-8 w-full')}>
            <Button
              variant="primary"
              text={i18n.t('CONVERSATION.NOT_FOUND.RETRY')}
              handlePress={fetchConversation}
            />
            <Pressable
              style={tailwind.style('flex-row justify-center items-center')}
              onPress={handleBackPress}>
              <Animated.Text style={tailwind.style('text-base font-inter-medium-24 text-gray-900')}>
                {i18n.t('CONVERSATION.NOT_FOUND.BACK_TO_HOME')}
              </Animated.Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </SafeAreaView>
    );
  }
  return null;
};

export default ChatScreen;
