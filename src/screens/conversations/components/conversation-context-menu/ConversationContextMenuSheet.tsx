import React, { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { BottomSheetHeader, Icon } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { useRefsContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { SnoozeOptionsSheet } from '@/screens/chat-screen/conversation-more-actions/SnoozeOptionsSheet';
import {
  snoozeUntilTimestamp,
  type SnoozeUntilOption,
} from '@/screens/chat-screen/conversation-more-actions/moreActionsLogic';
import { conversationActions } from '@/store/conversation/conversationActions';
import { setActionState } from '@/store/conversation/conversationActionSlice';
import { selectSingleConversation } from '@/store/conversation/conversationSelectedSlice';
import { selectCurrentUserAccount } from '@/store/auth/authSelectors';
import { useRequiredAttributes } from '@/screens/resolve-attributes/useRequiredAttributes';
import { selectConversationsState } from '@/store/conversation/conversationSelectors';
import {
  AddParticipant,
  CaretRight,
  MailIcon,
  PinIcon,
  TagGlyph,
  Trash,
  WarningIcon,
} from '@/svg-icons';
import type { ConversationStatus } from '@/types/common/ConversationStatus';
import { useTailwind } from '@/theme/useTailwind';
import { getStatusTypeIcon, useHaptic } from '@/utils';
import { isConversationUnread } from '@/utils/conversationUtils';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

import {
  contextMenuI18nKey,
  contextMenuSectionBreakAfter,
  conversationContextMenuItems,
  type ConversationContextMenuKey,
} from './conversationContextMenuLogic';

type ConversationContextMenuSheetProps = {
  sheetRef: React.RefObject<SheetRef | null>;
  conversationId: number | null;
  onDismiss: () => void;
};

const menuIcon = (key: ConversationContextMenuKey): React.ReactElement | null => {
  switch (key) {
    case 'mark_unread':
    case 'mark_read':
      return <MailIcon />;
    case 'pin':
    case 'unpin':
      return <PinIcon />;
    case 'resolved':
    case 'reopen':
    case 'pending':
    case 'snooze':
      return getStatusTypeIcon(
        key === 'reopen' ? 'open' : key === 'snooze' ? 'snoozed' : (key as ConversationStatus),
      );
    case 'priority':
      return <WarningIcon />;
    case 'label':
      return <TagGlyph stroke="#858585" />;
    case 'assign':
      return <AddParticipant />;
    case 'team':
      return <MailIcon />;
    case 'delete':
      return <Trash />;
    default:
      return null;
  }
};

export const ConversationContextMenuSheet = ({
  sheetRef,
  conversationId,
  onDismiss,
}: ConversationContextMenuSheetProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const haptic = useHaptic();
  const { actionsModalSheetRef } = useRefsContext();
  const currentAccount = useAppSelector(selectCurrentUserAccount);
  const conversations = useAppSelector(selectConversationsState).entities;
  const { hasMissingAttributes, openResolveForm } = useRequiredAttributes();
  const [snoozeOpen, setSnoozeOpen] = useState(false);

  const conversation = conversationId ? conversations[conversationId] : undefined;

  const menuItems = useMemo(() => {
    if (!conversation) return [];
    return conversationContextMenuItems({
      unread: isConversationUnread(conversation),
      pinned: conversation.pinned,
      status: conversation.status,
      isAdmin: currentAccount?.role === 'administrator',
    });
  }, [conversation, currentAccount?.role]);

  const dismissMenu = useCallback(() => {
    sheetRef.current?.dismiss();
  }, [sheetRef]);

  const openSubmenuSheet = useCallback(
    (action: 'Priority' | 'Label' | 'Assign' | 'TeamAssign') => {
      if (!conversation) return;
      dispatch(selectSingleConversation(conversation));
      dispatch(setActionState(action));
      dismissMenu();
      setTimeout(() => {
        actionsModalSheetRef.current?.present();
      }, 150);
    },
    [actionsModalSheetRef, conversation, dispatch, dismissMenu],
  );

  const changeStatus = useCallback(
    async (status: ConversationStatus, snoozedUntil: number | null = null) => {
      if (!conversation) return;
      if (status === 'resolved' && hasMissingAttributes(conversation)) {
        dismissMenu();
        openResolveForm({ conversationId: conversation.id });
        return;
      }
      await dispatch(
        conversationActions.toggleConversationStatus({
          conversationId: conversation.id,
          payload: { status, snoozed_until: snoozedUntil },
        }),
      );
      showToast({ message: i18n.t('CONVERSATION.STATUS_CHANGE') });
      dismissMenu();
    },
    [conversation, dispatch, dismissMenu, hasMissingAttributes, openResolveForm],
  );

  const handleSnoozeSelect = useCallback(
    (option: SnoozeUntilOption) => {
      setSnoozeOpen(false);
      void changeStatus('snoozed', snoozeUntilTimestamp(option));
    },
    [changeStatus],
  );

  const deleteConversation = useCallback(() => {
    if (!conversation) return;
    dismissMenu();
    Alert.alert(
      i18n.t('CONVERSATION.DELETE.TITLE', { conversationId: conversation.id }),
      i18n.t('CONVERSATION.DELETE.DESCRIPTION'),
      [
        { text: i18n.t('CONVERSATION.DELETE.CANCEL'), style: 'cancel' },
        {
          text: i18n.t('CONVERSATION.DELETE.CONFIRM'),
          style: 'destructive',
          onPress: async () => {
            try {
              await dispatch(
                conversationActions.deleteConversation({ conversationId: conversation.id }),
              ).unwrap();
              showToast({ message: i18n.t('CONVERSATION.DELETE.SUCCESS') });
            } catch (error) {
              showRequestFailure(error, i18n.t('CONVERSATION.DELETE.ERROR'));
            }
          },
        },
      ],
    );
  }, [conversation, dismissMenu, dispatch]);

  const handleMenuPress = useCallback(
    async (key: ConversationContextMenuKey) => {
      if (!conversation) return;
      haptic?.();

      switch (key) {
        case 'mark_unread':
          await dispatch(
            conversationActions.markMessagesUnread({ conversationId: conversation.id }),
          );
          dismissMenu();
          return;
        case 'mark_read':
          await dispatch(
            conversationActions.markMessageRead({ conversationId: conversation.id, force: true }),
          );
          dismissMenu();
          return;
        case 'pin':
          try {
            await dispatch(
              conversationActions.pinConversation({ conversationId: conversation.id }),
            ).unwrap();
            showToast({ message: i18n.t('CONVERSATION.CARD_CONTEXT_MENU.API.PIN.SUCCESS') });
            dismissMenu();
          } catch (error) {
            const pinError = (error as { error?: string })?.error;
            if (pinError === 'PIN_LIMIT_REACHED') {
              showToast({
                message: i18n.t('CONVERSATION.CARD_CONTEXT_MENU.API.PIN.LIMIT_REACHED'),
              });
            } else {
              showRequestFailure(error, i18n.t('CONVERSATION.CARD_CONTEXT_MENU.API.PIN.FAILED'));
            }
          }
          return;
        case 'unpin':
          try {
            await dispatch(
              conversationActions.unpinConversation({ conversationId: conversation.id }),
            ).unwrap();
            showToast({ message: i18n.t('CONVERSATION.CARD_CONTEXT_MENU.API.UNPIN.SUCCESS') });
            dismissMenu();
          } catch (error) {
            showRequestFailure(error, i18n.t('CONVERSATION.CARD_CONTEXT_MENU.API.UNPIN.FAILED'));
          }
          return;
        case 'resolved':
          await changeStatus('resolved');
          return;
        case 'reopen':
          await changeStatus('open');
          return;
        case 'pending':
          await changeStatus('pending');
          return;
        case 'snooze':
          setSnoozeOpen(true);
          return;
        case 'priority':
          openSubmenuSheet('Priority');
          return;
        case 'label':
          openSubmenuSheet('Label');
          return;
        case 'assign':
          openSubmenuSheet('Assign');
          return;
        case 'team':
          openSubmenuSheet('TeamAssign');
          return;
        case 'delete':
          deleteConversation();
          return;
        default:
          return;
      }
    },
    [
      changeStatus,
      conversation,
      deleteConversation,
      dispatch,
      dismissMenu,
      haptic,
      openSubmenuSheet,
    ],
  );

  const handleDismiss = () => {
    setSnoozeOpen(false);
    onDismiss();
  };

  const headerText = conversation
    ? conversation.meta?.sender?.name || `#${conversation.id}`
    : i18n.t('CONVERSATION.DEFAULT_HEADER_TITLE');

  return (
    <React.Fragment>
      <Sheet ref={sheetRef} autoSize onDismiss={handleDismiss}>
        <BottomSheetHeader headerText={headerText} />
        {conversation ? (
          <View style={tailwind.style('py-1 pl-3')}>
            {menuItems.map((item, index) => {
              const icon = menuIcon(item.key);
              const showDivider =
                contextMenuSectionBreakAfter[item.key] && index !== menuItems.length - 1;
              return (
                <React.Fragment key={item.key}>
                  <Pressable
                    onPress={() => void handleMenuPress(item.key)}
                    style={tailwind.style('flex flex-row items-center')}>
                    {icon ? (
                      <Animated.View style={tailwind.style('w-6 items-center')}>
                        <Icon icon={icon} size={24} />
                      </Animated.View>
                    ) : (
                      <Animated.View style={tailwind.style('w-6')} />
                    )}
                    <Animated.View
                      style={tailwind.style(
                        'flex-1 ml-3 flex-row items-center justify-between py-[11px] pr-3',
                        !showDivider && index !== menuItems.length - 1
                          ? 'border-b-[1px] border-blackA-A3'
                          : '',
                      )}>
                      <Animated.Text
                        style={tailwind.style(
                          'text-base font-inter-420-20 leading-[21px] tracking-[0.16px]',
                          item.destructive ? 'text-ruby-800' : 'text-gray-950',
                        )}>
                        {i18n.t(contextMenuI18nKey(item.key))}
                      </Animated.Text>
                      {item.hasSubmenu ? (
                        <Icon icon={<CaretRight stroke="#858585" />} size={16} />
                      ) : null}
                    </Animated.View>
                  </Pressable>
                  {showDivider ? (
                    <Animated.View style={tailwind.style('mx-3 my-1 border-b border-blackA-A3')} />
                  ) : null}
                </React.Fragment>
              );
            })}
          </View>
        ) : null}
      </Sheet>
      <SnoozeOptionsSheet
        visible={snoozeOpen}
        onClose={() => setSnoozeOpen(false)}
        onSelect={handleSnoozeSelect}
      />
    </React.Fragment>
  );
};
