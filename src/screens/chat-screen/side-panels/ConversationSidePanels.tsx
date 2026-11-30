import { useTailwind } from '@/theme/useTailwind';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useChatWindowContext } from '@/context';
import { useAppSelector } from '@/hooks';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { selectConversationById } from '@/store/conversation/conversationSelectors';

import { CommercialActionsPanel } from './CommercialActionsPanel';
import { ContactSidePanel } from './ContactSidePanel';
import { SideRail } from './PanelChrome';
import { SalesMethodPanel } from './SalesMethodPanel';
import { ScriptsPanel } from './ScriptsPanel';
import type { SidePanelId } from './sidePanelTypes';

export const ConversationSidePanels = () => {
  const tailwind = useTailwind();
  const { conversationId, pagerViewIndex } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inbox = useAppSelector(state =>
    conversation?.inboxId ? selectInboxById(state, conversation.inboxId) : undefined,
  );
  const [panel, setPanel] = useState<SidePanelId | null>(null);
  const { bottom } = useSafeAreaInsets();
  const close = () => setPanel(null);

  return (
    <>
      {pagerViewIndex === 0 && !panel ? (
        <SideRail onSelect={setPanel} showSalesMethod={inbox?.hasSalesMethods !== false} />
      ) : null}
      {panel ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            tailwind.style('bg-white'),
            { zIndex: 20, paddingBottom: bottom },
          ]}>
          {panel === 'contact' ? <ContactSidePanel onClose={close} /> : null}
          {panel === 'salesMethod' ? <SalesMethodPanel onClose={close} /> : null}
          {panel === 'commercial' ? <CommercialActionsPanel onClose={close} /> : null}
          {panel === 'scripts' ? <ScriptsPanel onClose={close} /> : null}
        </View>
      ) : null}
    </>
  );
};
