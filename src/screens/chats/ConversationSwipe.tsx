import React, { type PropsWithChildren, type ReactElement, useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components-next/common';
import { useAppDispatch } from '@/hooks';
import i18n from '@/i18n';
import { useStatusChange } from '@/screens/conversations/hooks/useStatusChange';
import { CheckIcon, ChatIcon } from '@/screens/crm/components/crmIcons';
import { conversationActions } from '@/store/conversation/conversationActions';
import { MarkAsRead, MarkAsUnRead } from '@/svg-icons';
import { tailwind } from '@/theme';
import type { Conversation } from '@/types';
import { useHaptic } from '@/utils';
import { isConversationUnread } from '@/utils/conversationUtils';
import { showRequestFailure } from '@/utils/requestError';

const TRIGGER_DISTANCE = 112;
const DRAG_START = 20;
const ACTION_WIDTH = 96;
const ICON_SIZE = 24;
const RESTING_SCALE = 0.82;
const ARM_MS = 120;
const WHITE = '#FFFFFF';
export const RESOLVE_COLOR = '#1F7A30';
export const READ_COLOR = '#1668B8';

type SwipeActionProps = {
  icon: ReactElement;
  label: string;
  color: string;
  side: 'left' | 'right';
  translation: SharedValue<number>;
};

const SwipeAction = ({ icon, label, color, side, translation }: SwipeActionProps) => {
  const haptic = useHaptic('medium');
  const direction = side === 'left' ? 1 : -1;
  const armed = () => {
    'worklet';
    return translation.value * direction >= TRIGGER_DISTANCE;
  };
  const buzz = () => void haptic?.();

  useAnimatedReaction(armed, (now, before) => {
    if (now && before === false) scheduleOnRN(buzz);
  });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withTiming(armed() ? 1 : RESTING_SCALE, { duration: ARM_MS }) }],
  }));

  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: color, alignItems: side === 'left' ? 'flex-start' : 'flex-end' },
      ]}>
      <Animated.View style={[styles.content, contentStyle]}>
        <Icon icon={icon} size={ICON_SIZE} />
        <Text
          numberOfLines={1}
          style={[tailwind.style('text-cxs font-inter-semibold-20'), styles.label]}>
          {label}
        </Text>
      </Animated.View>
    </View>
  );
};

export function ConversationSwipe({
  conversation,
  children,
}: PropsWithChildren<{ conversation: Conversation }>) {
  const dispatch = useAppDispatch();
  const changeStatus = useStatusChange();
  const row = useRef<SwipeableMethods>(null);
  const { id, status } = conversation;
  const unread = isConversationUnread(conversation);
  const resolved = status === 'resolved';

  useLayoutEffect(() => row.current?.reset(), [id]);

  const toggleRead = async () => {
    row.current?.close();
    const payload = { conversationId: id };
    try {
      await dispatch(
        unread
          ? conversationActions.markMessageRead({ ...payload, force: true })
          : conversationActions.markMessagesUnread(payload),
      ).unwrap();
    } catch (error) {
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    }
  };

  const toggleResolved = async () => {
    await changeStatus(conversation, resolved ? 'open' : 'resolved');
    row.current?.close();
  };

  return (
    <ReanimatedSwipeable
      ref={row}
      testID={`conversation-swipe-${id}`}
      leftThreshold={TRIGGER_DISTANCE}
      rightThreshold={TRIGGER_DISTANCE}
      dragOffsetFromLeftEdge={DRAG_START}
      dragOffsetFromRightEdge={DRAG_START}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableWillOpen={direction =>
        void (direction === SwipeDirection.RIGHT ? toggleRead() : toggleResolved())
      }
      renderLeftActions={(_, translation) => (
        <SwipeAction
          side="left"
          icon={unread ? <MarkAsRead /> : <MarkAsUnRead />}
          label={i18n.t(unread ? 'CONVERSATION.SWIPE.READ' : 'CONVERSATION.SWIPE.UNREAD')}
          color={READ_COLOR}
          translation={translation}
        />
      )}
      renderRightActions={(_, translation) => (
        <SwipeAction
          side="right"
          icon={
            resolved ? (
              <ChatIcon color={WHITE} size={ICON_SIZE} />
            ) : (
              <CheckIcon color={WHITE} size={ICON_SIZE} />
            )
          }
          label={i18n.t(resolved ? 'CONVERSATION.SWIPE.REOPEN' : 'CONVERSATION.SWIPE.RESOLVE')}
          color={RESOLVE_COLOR}
          translation={translation}
        />
      )}>
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, justifyContent: 'center' },
  content: { width: ACTION_WIDTH, alignItems: 'center', gap: 4 },
  label: { color: WHITE },
});
