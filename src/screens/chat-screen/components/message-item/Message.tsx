import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useRef, useState } from 'react';
import { Channel, Message } from '@/types';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { selectUser, selectUserThumbnail } from '@/store/auth/authSelectors';
import { selectAssignableAgentsByInboxId } from '@/store/assignable-agent/assignableAgentSelectors';
import { useChatWindowContext } from '@/context';
import { conversationActions } from '@/store/conversation/conversationActions';
import { removeLocalMessage } from '@/store/conversation/conversationSlice';
import { IOS_DESIGN, isPhoneNumberName, unixTimestampToReadableTime, useHaptic } from '@/utils';
import {
  ComposedBubble,
  CallBubble,
  DeliveryStatus,
  TextBubble,
  ActivityBubble,
  // LocationBubble,
  // ImageBubble,
  // AudioBubble,
  // VideoBubble,
  // FileBubble,
  EmailBubble,
  UnsupportedBubble,
  MessageError,
  ScheduledMessageNotice,
} from '../message-components';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import {
  // ATTACHMENT_TYPES,
  MESSAGE_STATUS,
  MESSAGE_VARIANTS,
  ORIENTATION,
  SENDER_TYPES,
  TEXT_MAX_WIDTH,
  CONTENT_TYPES,
  MESSAGE_TYPES,
} from '@/constants';
import i18n from '@/i18n';
import Clipboard from '@react-native-clipboard/clipboard';
import { CopyIcon, Trash, ReplyIcon, TranslateIcon, LockIcon } from '@/svg-icons';
import { setQuoteMessage } from '@/store/conversation/sendMessageSlice';
import { inboxSupportsReplyTo, isAWhatsAppChannel } from '@/utils';
import { MenuOption, MessageMenu } from '../message-menu';
import { Pressable, StyleSheet, View, Text } from 'react-native';
import { useContainerWidth } from '@/context';
import { Avatar, Icon } from '@/components-next';
import { useTargetMessageAnimation } from './useTargetMessageAnimation';
import { useMessageEntrance } from './useMessageEntrance';
import { BubbleTail } from './BubbleTail';
import { CaptainAvatar } from './CaptainAvatar';
import { usePaneRightInset } from '@/navigation/split/usePaneRightInset';
import { useIsInDetailPane } from '@/navigation/split/SplitViewContext';
import { messageBubbleBackgroundClass } from './messageBubbleTheme';
import {
  isBotSender,
  messageMetaLayout,
  resolveMessageMetaLayout,
  resolveMessageOrientation,
  showsSenderFooter,
} from './messageBubbleLayout';

const senderAvatarUri = (sender: Message['sender']): string | null => {
  if (!sender) {
    return null;
  }
  const extra = sender as { avatar_url?: string | null };
  const candidates = [
    'avatarUrl' in sender ? sender.avatarUrl : null,
    'thumbnail' in sender ? sender.thumbnail : null,
    extra.avatar_url,
  ];
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }
  return null;
};

const messageShowsAvatar = (
  item: Message,
  shouldShowAvatar: boolean,
  shouldGroupWithPrevious: boolean,
) =>
  IOS_DESIGN
    ? shouldShowAvatar && !item.sameSenderAsBelow
    : !shouldGroupWithPrevious && shouldShowAvatar;

const firstName = (name?: string | null) => {
  const trimmed = (name || '').trim();
  return isPhoneNumberName(trimmed) ? trimmed : trimmed.split(/\s+/)[0];
};

// Upper-cases the first character of each word; caseless scripts and emoji are unchanged.
const capitalizeWords = (text: string) =>
  text.replace(
    /(^|\s)(\S)/gu,
    (_, space: string, char: string) => space + char.toLocaleUpperCase(),
  );

type MessageComponentProps = {
  item: Message;
  index: number;
  isEmailInbox: boolean;
  currentUserId: number;
  isTargetMessage?: boolean;
};

type MessageWrapperProps = {
  children: React.ReactNode;
  item: Message;
  orientation: string;
  shouldGroupWithPrevious: boolean;
  shouldGroupWithNext: boolean;
  shouldShowAvatar: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  avatarInfo: { name: string | null | undefined; src?: any; isBot?: boolean }; // Updated type
  getMenuOptions: (message: Message) => MenuOption[];
  variant: string;
  channel?: Channel;
  isTargetMessage?: boolean;
  onRetry: () => void;
  canSendPublicReply: boolean;
  showSenderFooter?: boolean;
};

const variantTextMap = {
  [MESSAGE_VARIANTS.PRIVATE]: 'text-amber-900',
  [MESSAGE_VARIANTS.AGENT]: 'text-gray-950',
  [MESSAGE_VARIANTS.USER]: 'text-gray-950',
  [MESSAGE_VARIANTS.BOT]: 'text-gray-950',
  [MESSAGE_VARIANTS.TEMPLATE]: 'text-gray-950',
  [MESSAGE_VARIANTS.ERROR]: 'text-white',
  [MESSAGE_VARIANTS.EMAIL]: 'text-gray-950',
};

const variantBorderMap = {
  [MESSAGE_VARIANTS.AGENT]: 'border-gray-100',
  [MESSAGE_VARIANTS.USER]: 'border-gray-100',
  [MESSAGE_VARIANTS.BOT]: 'border-gray-100',
  [MESSAGE_VARIANTS.TEMPLATE]: 'border-gray-100',
  [MESSAGE_VARIANTS.ERROR]: 'border-gray-100',
  [MESSAGE_VARIANTS.EMAIL]: 'border-gray-100',
  [MESSAGE_VARIANTS.UNSUPPORTED]: 'border-gray-100',
};

type MessageTimestampProps = {
  item: Message;
  channel?: Channel;
  overlay: boolean;
};

const MessageTimestamp = ({ item, channel, overlay }: MessageTimestampProps) => {
  const tailwind = useTailwind();
  const timeColor = overlay ? 'text-white' : 'text-gray-700';

  return (
    <View
      style={tailwind.style(
        'flex flex-row items-center',
        overlay ? 'rounded-md bg-blackA-A9 px-1.5 py-[2px]' : '',
      )}>
      <Text
        style={tailwind.style('text-[11px] leading-[14px] font-inter-normal-20 pr-0.5', timeColor)}>
        {unixTimestampToReadableTime(item.createdAt)}
      </Text>
      <DeliveryStatus
        isPrivate={item.private}
        status={item.status}
        messageType={item.messageType}
        channel={channel}
        sourceId={item.sourceId}
        errorMessage={item.contentAttributes?.externalError || ''}
        deliveredColor={timeColor}
        sentColor={timeColor}
      />
      {item.private ? (
        <Icon
          icon={<LockIcon fill={tailwind.color(variantTextMap[MESSAGE_VARIANTS.PRIVATE])} />}
          size={11}
        />
      ) : null}
    </View>
  );
};

const MessageWrapper = ({
  children,
  item,
  orientation,
  shouldGroupWithPrevious,
  shouldGroupWithNext,
  shouldShowAvatar,
  avatarInfo,
  getMenuOptions,
  variant,
  channel,
  isTargetMessage = false,
  onRetry,
  canSendPublicReply,
  showSenderFooter = false,
}: MessageWrapperProps) => {
  const tailwind = useTailwind();
  const [menuOpen, setMenuOpen] = useState(false);
  const [senderHeld, setSenderHeld] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const senderReveal = useSharedValue(0);
  const paneRightInset = usePaneRightInset();
  const isInPane = useIsInDetailPane();
  const containerWidth = useContainerWidth();
  const { zoomStyle, highlightStyle } = useTargetMessageAnimation({
    isTargetMessage,
  });
  const entering = useMessageEntrance(item.id);

  useEffect(() => {
    senderReveal.value = withTiming(senderHeld ? 1 : 0, {
      duration: senderHeld ? 220 : 160,
      easing: Easing.out(Easing.cubic),
    });
  }, [senderHeld, senderReveal]);

  useEffect(
    () => () => {
      if (holdTimer.current) {
        clearTimeout(holdTimer.current);
      }
    },
    [],
  );

  const senderNameStyle = useAnimatedStyle(() => ({
    opacity: senderReveal.value * 0.85,
    transform: [{ translateY: (1 - senderReveal.value) * 6 }],
  }));

  const holdSenderName = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
    }
    holdTimer.current = setTimeout(() => setSenderHeld(true), 180);
  };

  const releaseSenderName = () => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    setSenderHeld(false);
  };

  const flexOrientationClass = () => {
    const map = {
      [ORIENTATION.LEFT]: 'items-start',
      [ORIENTATION.RIGHT]: 'items-end',
      [ORIENTATION.CENTER]: 'items-center',
    };
    return map[orientation];
  };

  const windowWidth = containerWidth - paneRightInset;
  // 56 is the sum of the left and right padding (12 + 12) and avatar width (24) and gap between avatar and message (8)
  const EMAIL_WIDTH = windowWidth - 56;
  const textMaxWidth = isInPane
    ? Math.max(TEXT_MAX_WIDTH, Math.round(windowWidth * 0.8))
    : TEXT_MAX_WIDTH;

  // Only the search-target row animates, so only it needs an Animated.View.
  const BubbleContainer = isTargetMessage ? Animated.View : View;

  const hasAvatar = messageShowsAvatar(item, shouldShowAvatar, shouldGroupWithPrevious);
  const isCompactAudio =
    !item.content?.trim() &&
    !!item.attachments?.some(attachment => attachment.fileType === 'audio');
  const isIndented = IOS_DESIGN
    ? shouldShowAvatar && !!item.sameSenderAsBelow
    : shouldGroupWithPrevious && orientation === ORIENTATION.LEFT;
  const isRight = orientation === ORIENTATION.RIGHT;
  const resolvedVariant = variant === MESSAGE_VARIANTS.TEMPLATE ? MESSAGE_VARIANTS.BOT : variant;
  const bubbleClass =
    variant === MESSAGE_VARIANTS.EMAIL
      ? messageBubbleBackgroundClass(
          isRight ? MESSAGE_VARIANTS.AGENT : MESSAGE_VARIANTS.USER,
          tailwind.isDark,
        )
      : messageBubbleBackgroundClass(resolvedVariant, tailwind.isDark);
  const shouldShowSenderName = showSenderFooter && !!avatarInfo.name;
  const shouldShowTail = hasAvatar && !isRight && variant !== MESSAGE_VARIANTS.UNSUPPORTED;
  const metaLayout = resolveMessageMetaLayout(item, {
    email: variant === MESSAGE_VARIANTS.EMAIL,
    showSenderName: shouldShowSenderName,
  });
  const bubblePadding =
    metaLayout === 'overlay' || metaLayout === 'embedded'
      ? 'p-0'
      : metaLayout === 'inline'
        ? 'pt-[6px] pb-[5px] pl-[10px] pr-2'
        : isCompactAudio
          ? 'pt-1.5 pb-1 pl-3 pr-2.5'
          : 'py-2 pl-3 pr-2.5';

  return (
    <Animated.View
      entering={entering}
      style={tailwind.style(
        flexOrientationClass(),
        isIndented ? (isRight ? 'mr-8' : 'ml-8') : '',
        IOS_DESIGN
          ? item.sideChangedFromAbove
            ? 'mt-4'
            : item.sameSenderAsAbove
              ? 'mt-[2px]'
              : 'mt-2.5'
          : [
              'my-[1px]',
              !shouldGroupWithPrevious && !shouldGroupWithNext ? 'mb-2' : 'mb-1',
              item.private ? 'my-1' : '',
              item.sideChangedFromAbove ? 'mt-4' : '',
            ].join(' '),
      )}>
      <View style={tailwind.style('flex flex-row')}>
        {hasAvatar && !isRight ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatarInfo.name || undefined}
            onPressIn={holdSenderName}
            onPressOut={releaseSenderName}
            style={tailwind.style('flex items-end justify-end mr-2')}>
            {avatarInfo.isBot ? (
              <CaptainAvatar />
            ) : (
              <Avatar size={'md'} src={avatarInfo.src} name={avatarInfo.name || ''} />
            )}
          </Pressable>
        ) : null}
        <MessageMenu menuOptions={getMenuOptions(item)} onOpenChange={setMenuOpen}>
          <BubbleContainer style={[tailwind.style('relative'), isTargetMessage && zoomStyle]}>
            <View
              style={tailwind.style(
                'relative rounded-2xl overflow-hidden',
                bubblePadding,
                `${variant === MESSAGE_VARIANTS.EMAIL ? `max-w-[${EMAIL_WIDTH}px]` : `max-w-[${textMaxWidth}px]`}`,
                bubbleClass,
                variantBorderMap[variant],
                shouldGroupWithNext && shouldGroupWithPrevious
                  ? orientation === ORIENTATION.LEFT
                    ? 'rounded-l-none'
                    : 'rounded-r-none'
                  : '',
                shouldGroupWithNext && !shouldGroupWithPrevious
                  ? orientation === ORIENTATION.LEFT
                    ? 'rounded-tl-none'
                    : 'rounded-tr-none'
                  : '',
                !shouldGroupWithNext && shouldGroupWithPrevious
                  ? orientation === ORIENTATION.LEFT
                    ? 'rounded-bl-none'
                    : 'rounded-br-none'
                  : '',
                shouldShowTail ? 'rounded-bl-none' : '',
              )}>
              {children}
              {/* Highlight overlay for target message */}
              {isTargetMessage && (
                <Animated.View
                  style={[tailwind.style('absolute inset-0 bg-white rounded-2xl'), highlightStyle]}
                  pointerEvents="none"
                />
              )}
              {menuOpen ? (
                <View
                  pointerEvents="none"
                  style={[
                    StyleSheet.absoluteFill,
                    tailwind.style('rounded-2xl border-2 border-blue-800'),
                    {
                      backgroundColor: tailwind.isDark
                        ? 'rgba(255,255,255,0.16)'
                        : 'rgba(15, 23, 42, 0.1)',
                    },
                  ]}
                />
              ) : null}
              {metaLayout !== 'embedded' &&
                (metaLayout === 'inline' || metaLayout === 'overlay' ? (
                  <View
                    style={tailwind.style(
                      'absolute flex-row items-center',
                      metaLayout === 'overlay' ? 'bottom-1.5 right-1.5' : 'bottom-[4px] right-2',
                    )}>
                    <MessageTimestamp
                      item={item}
                      channel={channel}
                      overlay={metaLayout === 'overlay'}
                    />
                  </View>
                ) : (
                  <View
                    style={tailwind.style(
                      'relative',
                      isCompactAudio
                        ? 'mt-1 flex flex-row items-center justify-end'
                        : 'h-[27px] pt-[11px] pb-0.5 flex flex-row items-baseline justify-end',
                    )}>
                    {shouldShowSenderName ? (
                      <Animated.Text
                        numberOfLines={1}
                        pointerEvents="none"
                        style={[
                          tailwind.style(
                            'absolute left-0 bottom-0.5 text-xs font-inter-420-20 tracking-[0.32px]',
                            variantTextMap[variant],
                          ),
                          { right: 72 },
                          senderNameStyle,
                        ]}>
                        {capitalizeWords(firstName(avatarInfo.name))}
                      </Animated.Text>
                    ) : null}
                    <View style={tailwind.style('flex flex-row items-center')}>
                      <Text
                        style={tailwind.style(
                          'text-xs font-inter-420-20 tracking-[0.32px] pr-1',
                          variantTextMap[variant],
                          orientation === ORIENTATION.LEFT ? 'opacity-85' : '',
                        )}>
                        {unixTimestampToReadableTime(item.createdAt)}
                      </Text>
                      <DeliveryStatus
                        isPrivate={item.private}
                        status={item.status}
                        messageType={item.messageType}
                        channel={channel}
                        sourceId={item.sourceId}
                        errorMessage={item.contentAttributes?.externalError || ''}
                        deliveredColor="text-gray-700"
                        sentColor="text-gray-700"
                      />
                      {item.private ? (
                        <Icon
                          icon={
                            <LockIcon
                              fill={tailwind.color(variantTextMap[MESSAGE_VARIANTS.PRIVATE])}
                            />
                          }
                          size={11}
                        />
                      ) : null}
                    </View>
                  </View>
                ))}
            </View>
            {shouldShowTail ? <BubbleTail color={tailwind.color(bubbleClass) as string} /> : null}
          </BubbleContainer>
        </MessageMenu>
        {hasAvatar && isRight ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={avatarInfo.name || undefined}
            onPressIn={holdSenderName}
            onPressOut={releaseSenderName}
            style={tailwind.style('flex items-end justify-end ml-2')}>
            {avatarInfo.isBot ? (
              <CaptainAvatar />
            ) : (
              <Avatar size={'md'} src={avatarInfo.src} name={avatarInfo.name || ''} />
            )}
          </Pressable>
        ) : null}
      </View>
      {item.status === MESSAGE_STATUS.FAILED ? (
        <MessageError
          message={item}
          orientation={orientation}
          onRetry={onRetry}
          canSendPublicReply={canSendPublicReply}
        />
      ) : null}
      {item.status === MESSAGE_STATUS.SCHEDULED ? (
        <ScheduledMessageNotice orientation={orientation} />
      ) : null}
    </Animated.View>
  );
};

export const MessageComponent = (props: MessageComponentProps) => {
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const { item, currentUserId, isEmailInbox, isTargetMessage = false } = props;
  const {
    messageType,
    contentType,
    status,
    sender,
    groupWithNext,
    groupWithPrevious,
    senderId,
    senderType,
  } = item;

  const hapticSelection = useHaptic();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const channel = conversation?.channel || conversation?.meta?.channel;
  const { inboxId } = conversation || {};
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));
  const currentUser = useAppSelector(selectUser);
  const currentUserThumbnail = useAppSelector(selectUserThumbnail);
  const inboxAgents = useAppSelector(state =>
    inboxId ? selectAssignableAgentsByInboxId(state, [inboxId], '') : [],
  );

  const variant = () => {
    if (item.private) return MESSAGE_VARIANTS.PRIVATE;
    if (isEmailInbox) {
      const emailInboxTypes = [MESSAGE_TYPES.INCOMING, MESSAGE_TYPES.OUTGOING];
      if (emailInboxTypes.includes(messageType)) {
        return MESSAGE_VARIANTS.EMAIL;
      }
    }
    if (contentType === CONTENT_TYPES.INCOMING_EMAIL) {
      return MESSAGE_VARIANTS.EMAIL;
    }
    if (status === MESSAGE_STATUS.FAILED) return MESSAGE_VARIANTS.ERROR;
    if (item.contentAttributes?.isUnsupported) return MESSAGE_VARIANTS.UNSUPPORTED;

    const senderTypeValue = senderType ?? sender?.type;
    if (messageType === MESSAGE_TYPES.OUTGOING && isBotSender(senderTypeValue)) {
      return MESSAGE_VARIANTS.BOT;
    }

    const variants = {
      [MESSAGE_TYPES.INCOMING]: MESSAGE_VARIANTS.USER,
      [MESSAGE_TYPES.ACTIVITY]: MESSAGE_VARIANTS.ACTIVITY,
      [MESSAGE_TYPES.OUTGOING]: MESSAGE_VARIANTS.AGENT,
      [MESSAGE_TYPES.TEMPLATE]: MESSAGE_VARIANTS.TEMPLATE,
    };

    return variants[messageType] || MESSAGE_VARIANTS.USER;
  };

  const handleCopyMessage = (content: string) => {
    hapticSelection?.();
    if (content) {
      Clipboard.setString(content);
      showToast({ message: i18n.t('CONVERSATION.COPY_MESSAGE') });
    }
  };

  const handleDeleteMessage = async (messageId: number | string) => {
    if (item.status === MESSAGE_STATUS.SCHEDULED) {
      dispatch(removeLocalMessage({ conversationId, messageId }));
      return;
    }
    await dispatch(
      conversationActions.deleteMessage({ conversationId, messageId: messageId as number }),
    );
    showToast({ message: i18n.t('CONVERSATION.DELETE_MESSAGE_SUCCESS') });
  };

  const handleQuoteReply = (message: Message) => {
    dispatch(setQuoteMessage(message));
  };

  // Mirrors the condition the reply box uses to decide between reply and note mode, so the retry
  // button is offered exactly where a public reply could still be composed.
  const canSendPublicReply = !!conversation?.canReply || isAWhatsAppChannel(inbox);

  const handleRetryMessage = async () => {
    hapticSelection?.();
    try {
      await dispatch(conversationActions.retryMessage(item)).unwrap();
    } catch (error) {
      showRequestFailure(error, i18n.t('CONVERSATION.RETRY_MESSAGE_ERROR'));
    }
  };

  const handleTranslateMessage = async (messageId: number) => {
    hapticSelection?.();
    const targetLanguage = i18n.locale?.split('_')[0] || 'en';
    try {
      await dispatch(
        conversationActions.translateMessage({ conversationId, messageId, targetLanguage }),
      ).unwrap();
      showToast({ message: i18n.t('CONVERSATION.TRANSLATE_SUCCESS') });
    } catch (error) {
      showRequestFailure(error, i18n.t('CONVERSATION.TRANSLATE_ERROR'));
    }
  };

  const getMenuOptions = (message: Message): MenuOption[] => {
    const {
      messageType,
      content,
      attachments,
      private: isPrivate,
      status: messageStatus,
    } = message;
    const hasText = !!content;
    const hasAttachments = !!(attachments && attachments.length > 0);
    const isDeleted = message.contentAttributes?.deleted;
    const isFailedOrProcessing =
      messageStatus === MESSAGE_STATUS.FAILED ||
      messageStatus === MESSAGE_STATUS.PROGRESS ||
      messageStatus === MESSAGE_STATUS.SCHEDULED;

    const menuOptions: MenuOption[] = [];
    if (messageType === MESSAGE_TYPES.ACTIVITY || isDeleted) {
      return [];
    }

    if (hasText) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.COPY'),
        icon: <CopyIcon />,
        handleOnPressMenuOption: () => handleCopyMessage(content),
        destructive: false,
      });

      const targetLanguage = i18n.locale?.split('_')[0] || 'en';
      const hasTranslationForLocale = !!message.contentAttributes?.translations?.[targetLanguage];
      if (!hasTranslationForLocale) {
        menuOptions.push({
          title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.TRANSLATE'),
          icon: <TranslateIcon />,
          handleOnPressMenuOption: () => handleTranslateMessage(message.id),
          destructive: false,
        });
      }
    }

    if (!isPrivate && !isFailedOrProcessing && inboxSupportsReplyTo(inbox).outgoing) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.REPLY'),
        icon: <ReplyIcon />,
        handleOnPressMenuOption: () => handleQuoteReply(message),
        destructive: false,
      });
    }

    if (hasAttachments || hasText) {
      menuOptions.push({
        title: i18n.t('CONVERSATION.LONG_PRESS_ACTIONS.DELETE_MESSAGE'),
        icon: <Trash />,
        handleOnPressMenuOption: () => handleDeleteMessage(message.id),
        destructive: true,
      });
    }

    return menuOptions;
  };

  const shouldShowAvatar = () => {
    if (messageType === MESSAGE_TYPES.ACTIVITY) return false;
    return true;
  };

  const isMyMessage = () => {
    if (status === MESSAGE_STATUS.PROGRESS && messageType === MESSAGE_TYPES.OUTGOING) {
      return true;
    }
    if (status === MESSAGE_STATUS.SCHEDULED && messageType === MESSAGE_TYPES.OUTGOING) {
      return true;
    }

    const senderIdentifier = senderId ?? sender?.id;
    const senderTypeValue = senderType ?? sender?.type;

    if (!senderTypeValue || !senderIdentifier) {
      return false;
    }

    return (
      senderTypeValue.toLowerCase() === SENDER_TYPES.USER.toLowerCase() &&
      currentUserId === senderIdentifier
    );
  };

  const orientation = () =>
    resolveMessageOrientation({
      messageType,
      senderType: senderType ?? sender?.type,
    });

  const shouldGroupWithNext = () => {
    if (status === MESSAGE_STATUS.FAILED || status === MESSAGE_STATUS.SCHEDULED) return false;
    return groupWithNext ?? false;
  };

  const shouldGroupWithPrevious = () => {
    if (status === MESSAGE_STATUS.FAILED || status === MESSAGE_STATUS.SCHEDULED) return false;
    return groupWithPrevious ?? false;
  };

  const avatarInfo = () => {
    const senderTypeValue = senderType ?? sender?.type;
    const senderIdentifier = senderId ?? sender?.id;

    if (isBotSender(senderTypeValue)) {
      return {
        name: i18n.t('CONVERSATION.BOT'),
        isBot: true,
      };
    }

    let name = sender?.name?.trim() || '';
    let uri = senderAvatarUri(sender);

    const isContactSender =
      senderTypeValue?.toLowerCase() === SENDER_TYPES.CONTACT.toLowerCase() ||
      messageType === MESSAGE_TYPES.INCOMING;

    if (!uri && isContactSender && conversation?.meta?.sender) {
      const contact = conversation.meta.sender;
      uri = senderAvatarUri(contact);
      name = name || contact.name?.trim() || '';
    }

    if (!uri && senderIdentifier === currentUserId) {
      uri = currentUserThumbnail ?? null;
      name = name || currentUser?.name?.trim() || '';
    }

    if (
      !uri &&
      senderIdentifier &&
      senderTypeValue?.toLowerCase() === SENDER_TYPES.USER.toLowerCase()
    ) {
      const agent = inboxAgents.find(entry => entry.id === senderIdentifier);
      if (agent) {
        const thumbnail =
          'thumbnail' in agent && typeof agent.thumbnail === 'string' ? agent.thumbnail : '';
        if (thumbnail.trim()) {
          uri = thumbnail.trim();
        }
        name = name || agent.name?.trim() || '';
      }
    }

    return {
      name,
      ...(uri ? { src: { uri } } : {}),
    };
  };
  // TODO: Add this once we have a proper way to render single attachments
  // const renderSingleAttachment = (attachment: ImageMetadata) => {
  //   switch (attachment.fileType) {
  //     case ATTACHMENT_TYPES.LOCATION:
  //       return (
  //         <LocationBubble
  //           latitude={attachment.coordinatesLat ?? 0}
  //           longitude={attachment.coordinatesLong ?? 0}
  //           variant={variant()}
  //         />
  //       );
  //     case ATTACHMENT_TYPES.IMAGE:
  //       return <ImageBubble imageSrc={attachment.dataUrl} />;
  //     case ATTACHMENT_TYPES.AUDIO:
  //       return <AudioBubble audioSrc={attachment.dataUrl} variant={variant()} />;
  //     case ATTACHMENT_TYPES.VIDEO:
  //       return <VideoBubble videoSrc={attachment.dataUrl} />;
  //     case ATTACHMENT_TYPES.FILE:
  //       return <FileBubble fileSrc={attachment.dataUrl} variant={variant()} />;
  //     default:
  //       return <TextBubble item={item} variant={variant()} />;
  //   }
  // };

  const renderMessageContent = () => {
    if (messageType === MESSAGE_TYPES.ACTIVITY) {
      return <ActivityBubble text={item.content} timeStamp={item.createdAt} />;
    }

    const attachments = item.attachments;
    const isReplyMessage = item.contentAttributes?.inReplyTo;
    const isUnsupported = item.contentAttributes?.isUnsupported;
    const senderFooter = showsSenderFooter({
      senderName: avatarInfo().name,
      isOwnMessage: isMyMessage(),
      showAvatar: messageShowsAvatar(item, shouldShowAvatar(), shouldGroupWithPrevious()),
      email: variant() === MESSAGE_VARIANTS.EMAIL,
      layout: messageMetaLayout(item),
    });
    let messageContent;

    if (isUnsupported) {
      messageContent = <UnsupportedBubble />;
    } else if (contentType === CONTENT_TYPES.VOICE_CALL) {
      messageContent = <CallBubble item={item} variant={variant()} />;
    } else if (contentType === CONTENT_TYPES.INCOMING_EMAIL) {
      messageContent = <EmailBubble item={item} variant={variant()} orientation={orientation()} />;
    } else if (isEmailInbox && !item.private) {
      messageContent = <EmailBubble item={item} variant={variant()} orientation={orientation()} />;
    }
    // TODO: Add this once we have a proper way to render single attachments
    // else if (attachments?.length === 1 && !item.content && !isReplyMessage) {
    //   messageContent = renderSingleAttachment(attachments[0]);
    // }
    else if (attachments?.length >= 1 || isReplyMessage) {
      messageContent = (
        <ComposedBubble
          item={item}
          variant={variant()}
          orientation={orientation()}
          inlineTime={!senderFooter}
        />
      );
    } else if (item.content) {
      messageContent = <TextBubble item={item} variant={variant()} inlineTime={!senderFooter} />;
    } else {
      return <View />;
    }

    return (
      <MessageWrapper
        item={item}
        orientation={orientation()}
        shouldGroupWithPrevious={shouldGroupWithPrevious()}
        shouldGroupWithNext={shouldGroupWithNext()}
        shouldShowAvatar={shouldShowAvatar()}
        showSenderFooter={senderFooter}
        avatarInfo={avatarInfo()}
        getMenuOptions={getMenuOptions}
        variant={variant()}
        channel={channel}
        isTargetMessage={isTargetMessage}
        onRetry={handleRetryMessage}
        canSendPublicReply={canSendPublicReply}>
        {messageContent}
      </MessageWrapper>
    );
  };

  return renderMessageContent();
};
