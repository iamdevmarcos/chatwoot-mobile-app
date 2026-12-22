import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';
import { useStore } from 'react-redux';

import { useAppDispatch, useAppSelector } from '@/hooks';
import { useSplitView } from '@/navigation/split/SplitViewContext';
import type { RootState } from '@/store';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { resetSentMessage, setMessageContent } from '@/store/conversation/sendMessageSlice';
import { useHaptic } from '@/utils';
import { getLastMessage } from '@/utils/conversationUtils';
import { isVoiceCallMessage } from '@/utils/voiceCallRouting';

import { MyDayButton } from './components/MyDayButton';
import { MyDaySheet } from './components/MyDaySheet';
import { suggestedMessage } from './myDayCopy';
import { MY_DAY_MOCK_COUNT } from './myDayMock';
import { repliedSince } from './myDayModel';
import type { MyDayItem } from './myDayTypes';
import { useMyDay } from './useMyDay';

const REOPEN_DELAY_MS = 350;

type OpenedItem = { key: string; item: MyDayItem; openedAt: number };

export const MyDay = ({
  hidden,
  compact,
  onShownChange,
}: {
  hidden: boolean;
  compact: boolean;
  onShownChange: (shown: boolean) => void;
}) => {
  const dispatch = useAppDispatch();
  const store = useStore<RootState>();
  const navigation = useNavigation();
  const splitView = useSplitView();
  const tap = useHaptic('selection');
  const { key, items, now, ready, failed, focused, refresh, complete, snooze } = useMyDay();
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState<OpenedItem | null>(null);
  const leaving = useRef(false);
  const away = useRef(false);

  const replied = useAppSelector(state => {
    if (!opened || opened.key !== key) return false;
    const conversation = selectConversationById(state, opened.item.conversationId);
    return repliedSince(conversation?.messages ?? [], opened.openedAt);
  });

  const shown = !hidden && ready;
  useEffect(() => onShownChange(shown), [onShownChange, shown]);

  useEffect(() => {
    setOpen(false);
    leaving.current = false;
    away.current = false;
  }, [key]);

  useEffect(() => {
    if (!replied || !opened) return;
    complete(opened.item);
    setOpened(null);
  }, [complete, opened, replied]);

  useEffect(() => {
    if (!focused) {
      away.current = leaving.current;
      return undefined;
    }
    if (!away.current) return undefined;
    away.current = false;
    leaving.current = false;
    dispatch(resetSentMessage());
    const timer = setTimeout(() => setOpen(true), REOPEN_DELAY_MS);
    return () => clearTimeout(timer);
  }, [dispatch, focused]);

  const fillReply = useCallback(
    (item: MyDayItem) => {
      const conversation = selectConversationById(store.getState(), item.conversationId);
      const opensAsNote = conversation && isVoiceCallMessage(getLastMessage(conversation));
      dispatch(resetSentMessage());
      dispatch(setMessageContent(opensAsNote ? '' : suggestedMessage(item)));
    },
    [dispatch, store],
  );

  const openItem = (item: MyDayItem) => {
    if (!key) return;
    tap?.();
    if (MY_DAY_MOCK_COUNT > 0) {
      complete(item);
      return;
    }
    setOpen(false);
    setOpened({ key, item, openedAt: Date.now() });
    if (splitView) {
      if (splitView.selectedConversationId === item.conversationId) return;
      fillReply(item);
      splitView.openConversation(item.conversationId);
      return;
    }
    fillReply(item);
    leaving.current = true;
    navigation.dispatch(StackActions.push('ChatScreen', { conversationId: item.conversationId }));
  };

  return (
    <>
      {shown ? (
        <MyDayButton
          count={items.length}
          failed={failed}
          compact={compact}
          onPress={() => {
            tap?.();
            setOpen(true);
            void refresh();
          }}
        />
      ) : null}
      <MyDaySheet
        visible={open}
        items={items}
        now={now}
        failed={failed}
        onClose={() => setOpen(false)}
        onRetry={() => void refresh()}
        onAction={openItem}
        onSnooze={(item, choice) => {
          tap?.();
          snooze(item, choice);
        }}
      />
    </>
  );
};
