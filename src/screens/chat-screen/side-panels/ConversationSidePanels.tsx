import { StackActions, useNavigation } from '@react-navigation/native';
import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useChatWindowContext } from '@/context';
import { useAppSelector } from '@/hooks';
import { useIsInDetailPane, useSplitView } from '@/navigation/split/SplitViewContext';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { selectConversationById } from '@/store/conversation/conversationSelectors';

import { CommercialActionsPanel } from './CommercialActionsPanel';
import { CHAT_HEADER_HEIGHT, useFloatingHeaderInset } from '../useFloatingHeaderInset';
import { SideRail } from './PanelChrome';
import { SalesMethodPanel } from './SalesMethodPanel';
import { ScriptsPanel } from './ScriptsPanel';
import type { SidePanelId } from './sidePanelTypes';

export const ConversationSidePanels = () => {
  const tailwind = useTailwind();
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inbox = useAppSelector(state =>
    conversation?.inboxId ? selectInboxById(state, conversation.inboxId) : undefined,
  );
  const [panel, setPanel] = useState<Exclude<SidePanelId, 'contact'> | null>(null);
  const { bottom } = useSafeAreaInsets();
  const headerInset = useFloatingHeaderInset();
  const topInset = Math.max(0, headerInset - CHAT_HEADER_HEIGHT);
  const navigation = useNavigation();
  const splitView = useSplitView();
  const isInDetailPane = useIsInDetailPane();
  const close = () => setPanel(null);

  const select = (id: SidePanelId) => {
    if (id !== 'contact') {
      setPanel(id);
      return;
    }
    if (isInDetailPane && splitView) {
      splitView.openContact();
      return;
    }
    navigation.dispatch(StackActions.push('ContactDetails', { conversationId }));
  };

  return (
    <>
      {!panel ? (
        <SideRail onSelect={select} showSalesMethod={inbox?.hasSalesMethods !== false} />
      ) : null}
      {panel ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            tailwind.style('bg-white'),
            { zIndex: 20, paddingTop: topInset, paddingBottom: bottom },
          ]}>
          {panel === 'salesMethod' ? <SalesMethodPanel onClose={close} /> : null}
          {panel === 'commercial' ? <CommercialActionsPanel onClose={close} /> : null}
          {panel === 'scripts' ? <ScriptsPanel onClose={close} /> : null}
        </View>
      ) : null}
    </>
  );
};
