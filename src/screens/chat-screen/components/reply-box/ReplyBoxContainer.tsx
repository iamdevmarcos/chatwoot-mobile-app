import { useTailwind } from '@/theme/useTailwind';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, TextInput, View } from 'react-native';
import {
  KeyboardAvoidingView,
  KeyboardStickyView,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useChatWindowContext, useRefsContext } from '@/context';
import {
  IOS_DESIGN,
  useHaptic,
  isAWhatsAppChannel,
  isAnEmailChannel,
  isASmsInbox,
  isAFacebookInbox,
  isALineChannel,
  isATelegramChannel,
  isAWebWidgetInbox,
  isAPIInbox,
  isAnInstagramChannel,
} from '@/utils';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { INBOX_TYPES, MESSAGE_MAX_LENGTH, REPLY_EDITOR_MODES } from '@/constants';
import {
  selectMessageContent,
  selectAttachments,
  selectQuoteMessage,
  resetSentMessage,
  selectIsPrivateMessage,
  togglePrivateMessage,
  setMessageContent,
  setQuoteMessage,
  updateAttachments,
  selectEmailDraft,
  setEmailDraft,
  updateEmailDraft,
  clearEmailRecipients,
} from '@/store/conversation/sendMessageSlice';
import { useIsInComposePane, useSplitView } from '@/navigation/split/SplitViewContext';
import { PaneHeader } from '@/navigation/split/PaneHeader';
import { GlassCircleButton } from '@/components-next/side-toolbar/GlassCircleButton';
import { GlassPillButton } from '@/components-next/side-toolbar/GlassPillButton';
import { CloseIcon } from '@/svg-icons';
import { Locked, Unlock } from './MessageTextInput';
import { selectUserId, selectUserName, selectUserThumbnail } from '@/store/auth/authSelectors';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { conversationActions } from '@/store/conversation/conversationActions';

import {
  separateBoldItalic,
  applyWhatsAppFormat,
  type TextRange,
  type WhatsAppFormat,
} from '@/utils/whatsAppFormat';
import { COMPOSER_BUTTON_SIZE, COMPOSER_GAP } from './composerMotion';
import { WhatsAppFormatBar } from './WhatsAppFormatBar';
import { AttachButton } from './buttons/AttachButton';
import { SendMessageButton } from './buttons/SendMessageButton';
import { MessageTextInput } from './MessageTextInput';
import { QuoteReply } from './QuoteReply';
import { ReplyWarning } from './ReplyWarning';
import { ReplyWindowClosed, ReplyWindowCountdown } from './ReplyWindowCountdown';
import { CannedResponses } from './CannedResponses';
import { AttachedMedia } from '../message-components/AttachedMedia';
import { AttachmentPanel, type AttachmentKey } from './AttachmentPanel';
import { handleAttachFile, handleOpenPhotosLibrary, showFileSizeLimit } from './attachmentActions';
import { CameraCaptureModal } from '../camera/CameraCaptureModal';
import { AttachmentFile, SendMessagePayload } from '@/store/conversation/conversationTypes';
import { TypingIndicator } from './TypingIndicator';
import { getLastMessage, getTypingUsersText } from '@/utils';
import { isVoiceCallMessage } from '@/utils/voiceCallRouting';
import { selectTypingUsersByConversationId } from '@/store/conversation/conversationTypingSlice';
import { Agent, CannedResponse, Conversation } from '@/types';
import AnalyticsHelper from '@/utils/analyticsUtils';
import { importPastedItems } from '@/utils/composerPaste';
import {
  assetWithinUploadLimit,
  attachmentFileFromAsset,
  attachmentUploadLimit,
} from '@/utils/conversationMediaPicker';
import { subscribeComposerPaste } from '@/utils/composerPasteNative';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';
import { CONVERSATION_EVENTS } from '@/constants/analyticsEvents';
import {
  allMessageVariables,
  replaceMessageVariables,
  getAllUndefinedVariablesInMessage,
} from '@/utils/messageVariableUtils';
import { ReplyEmailHead } from './ReplyEmailHead';
import { getLastEmailInSelectedChat } from '@/store/conversation/conversationSelectors';
import { selectAssignableParticipantsByInboxId } from '@/store/assignable-agent/assignableAgentSelectors';
import { AudioRecorder, type AudioRecorderHandle } from '../audio-recorder/AudioRecorder';
import type { HoldOutcome } from '../audio-recorder/holdToRecord';
import type { VoiceContainer } from '../audio-recorder/androidRecordPlan';
import { CameraButton } from './buttons/CameraButton';
import { ReplyGlassCircle } from './buttons/ReplyGlassCircle';
import { ReplySendOrMicButton } from './buttons/ReplySendOrMicButton';
import { AddAttachmentMenu } from './AddAttachmentMenu';
import { Icon } from '@/components-next/common';
import { AddIcon } from '@/svg-icons';
import { CopilotMenu } from '../copilot/CopilotMenu';
import { CopilotEditorSection } from '../copilot/CopilotEditorSection';
import { CopilotInputBar } from '../copilot/CopilotInputBar';
import { ToneSelectionSheet } from '../copilot/ToneSelectionSheet';
import {
  selectIsCopilotActive,
  selectIsGenerating,
  selectGeneratedContent,
  selectOriginalContent,
  selectFollowUpContext,
  setOriginalContent,
  resetCopilot,
} from '@/store/copilot/copilotSlice';
import { executeCopilotAction, sendCopilotFollowUp } from '@/store/copilot/copilotActions';
import type { CopilotActionKey } from '@/types/Copilot';
import { usePaneRightInset } from '@/navigation/split/usePaneRightInset';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { Asset } from 'react-native-image-picker';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { TabBarExcludedScreenParamList } from '@/navigation/tabs/AppTabs';

// TODO: Implement this
// const globalConfig = {
//   directUploadsEnabled: true,
// };

const COMPOSER_EDGE = 12;
const HELD_RECORDER_STYLE = {
  position: 'absolute',
  left: COMPOSER_EDGE,
  right: COMPOSER_EDGE + COMPOSER_BUTTON_SIZE + COMPOSER_GAP,
  bottom: 8,
  zIndex: 30,
} as const;

const AnimatedKeyboardStickyView = Animated.createAnimatedComponent(KeyboardStickyView);
const BottomSheetContent = () => {
  const tailwind = useTailwind();
  const paneRightInset = usePaneRightInset();
  const iosStyle = IOS_DESIGN;
  const navigation = useNavigation<NativeStackNavigationProp<TabBarExcludedScreenParamList>>();
  const isComposer = useIsInComposePane();
  const screenFocused = useIsFocused();
  const splitView = useSplitView();
  const isComposeColumnOpen = splitView?.secondary?.kind === 'compose';
  const openComposer = () =>
    splitView ? splitView.openCompose() : navigation.navigate('ComposeScreen', { conversationId });
  const closeComposer = () => (splitView ? splitView.closeSecondary() : navigation.goBack());
  const hapticSelection = useHaptic();
  const dispatch = useAppDispatch();
  const { bottom } = useSafeAreaInsets();
  const { progress: keyboardProgress } = useReanimatedKeyboardAnimation();
  const { messageListRef, whatsAppTemplatesSheetRef, macrosListSheetRef } = useRefsContext();

  // Selectors
  const userId = useAppSelector(selectUserId);
  const userThumbnail = useAppSelector(selectUserThumbnail);
  const userName = useAppSelector(selectUserName);
  const messageContent = useAppSelector(selectMessageContent);
  const attachedFiles = useAppSelector(selectAttachments);
  const quoteMessage = useAppSelector(selectQuoteMessage);
  const isPrivate = useAppSelector(selectIsPrivateMessage);

  // Context
  const {
    isAddMenuOptionSheetOpen,
    setAddMenuOptionSheetState,
    textInputRef,
    isTextInputFocused,
    conversationId,
    isVoiceRecorderOpen,
    setIsVoiceRecorderOpen,
    isCopilotMenuOpen,
    setIsCopilotMenuOpen,
  } = useChatWindowContext();

  // Copilot
  const copilotAbortRef = useRef<{ abort: () => void; unwrap: () => Promise<unknown> } | null>(
    null,
  );
  const isCopilotActive = useAppSelector(selectIsCopilotActive);
  const isGenerating = useAppSelector(selectIsGenerating);
  const generatedContent = useAppSelector(selectGeneratedContent);
  const originalContent = useAppSelector(selectOriginalContent);
  const followUpContext = useAppSelector(selectFollowUpContext);
  const { toneSelectionSheetRef } = useRefsContext();

  // Reset copilot state and abort in-flight requests when conversation changes or unmount
  useEffect(() => {
    copilotAbortRef.current?.abort();
    dispatch(resetCopilot());
    setIsCopilotMenuOpen(false);
    toneSelectionSheetRef.current?.dismiss();
    return () => {
      copilotAbortRef.current?.abort();
      dispatch(resetCopilot());
    };
  }, [conversationId, dispatch, setIsCopilotMenuOpen, toneSelectionSheetRef]);

  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const { inboxId, canReply } = conversation || {};
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));

  const ownsPaste = screenFocused && (isComposer || !isComposeColumnOpen);
  const uploadLimit = attachmentUploadLimit(inbox);

  useEffect(() => {
    if (!ownsPaste) {
      return undefined;
    }
    return subscribeComposerPaste(items => {
      const result = importPastedItems(items, uploadLimit);
      if (result.status === 'too-large') {
        showToast({ message: i18n.t('CONVERSATION.FILE_SIZE_LIMIT', { size: uploadLimit }) });
        return;
      }
      if (result.status === 'accepted') {
        dispatch(updateAttachments(result.assets));
      }
    });
  }, [ownsPaste, dispatch, uploadLimit]);

  const selectAgents = useAppSelector(selectAssignableParticipantsByInboxId);
  const agents = inboxId ? selectAgents(inboxId, '') : [];

  const [replyEditorMode, setReplyEditorMode] = useState(REPLY_EDITOR_MODES.REPLY);
  const emailDraft = useAppSelector(selectEmailDraft);
  const isDraftForThisConversation = emailDraft.conversationId === conversationId;
  const ccEmails = isDraftForThisConversation ? emailDraft.cc : '';
  const bccEmails = isDraftForThisConversation ? emailDraft.bcc : '';
  const toEmails = isDraftForThisConversation ? emailDraft.to : '';
  const setCCEmails = (cc: string) => dispatch(updateEmailDraft({ conversationId, cc }));
  const setBCCEmails = (bcc: string) => dispatch(updateEmailDraft({ conversationId, bcc }));
  const setToEmails = (to: string) => dispatch(updateEmailDraft({ conversationId, to }));
  const [copilotFollowUpText, setCopilotFollowUpText] = useState('');

  const typingUsers = useAppSelector(selectTypingUsersByConversationId(conversationId));
  const typingText = useMemo(() => getTypingUsersText({ users: typingUsers }), [typingUsers]);

  const attachmentsLength = useMemo(() => attachedFiles.length, [attachedFiles.length]);

  const shouldShowReplyHeader = inbox && isAnEmailChannel(inbox) && !isPrivate;

  const lastEmail = useAppSelector(state =>
    shouldShowReplyHeader ? getLastEmailInSelectedChat(state, { conversationId }) : null,
  );

  useEffect(() => {
    if (!lastEmail) return;
    if (isDraftForThisConversation && emailDraft.sourceMessageId === lastEmail.id) return;
    const emailAttributes = lastEmail.contentAttributes?.email;
    if (!emailAttributes) return;

    // Retrieve the email of the current conversation's sender
    const conversationContact = conversation?.meta?.sender?.email || '';
    const from = emailAttributes.from ?? [];
    let cc = emailAttributes.cc ? [...emailAttributes.cc] : [];
    let to: string[] = [];

    // there might be a situation where the current conversation will include a message from a third person,
    // and the current conversation contact is in CC.
    // This is an edge-case, reported here: CW-1511 [ONLY FOR INTERNAL REFERENCE]
    // So we remove the current conversation contact's email from the CC list if present
    if (cc.includes(conversationContact)) {
      cc = cc.filter(email => email !== conversationContact);
    }

    // If the last incoming message sender is different from the conversation contact, add them to the "to"
    // and add the conversation contact to the CC
    if (!from.includes(conversationContact)) {
      to.push(...from);
      cc.push(conversationContact);
    }

    // Remove the conversation contact's email from the BCC list if present
    let bcc = (emailAttributes.bcc || []).filter(email => email !== conversationContact);

    // Ensure only unique email addresses are in the CC list
    bcc = [...new Set(bcc)];
    cc = [...new Set(cc)];
    to = [...new Set(to)];
    dispatch(
      setEmailDraft({
        conversationId,
        sourceMessageId: lastEmail.id,
        to: to.join(', '),
        cc: cc.join(', '),
        bcc: bcc.join(', '),
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEmail]);

  const messageVariables = allMessageVariables({
    conversation: conversation as Conversation,
  });

  const [opensOnCall, setOpensOnCall] = useState<boolean>();
  useEffect(() => {
    if (opensOnCall !== undefined || !conversation) return;
    const lastMessage = getLastMessage(conversation);
    setOpensOnCall(isVoiceCallMessage(lastMessage));
  }, [conversation, opensOnCall]);

  const canSendReply = !!canReply || (!!inbox && isAWhatsAppChannel(inbox));
  useEffect(() => {
    if (canSendReply) {
      setReplyEditorMode(REPLY_EDITOR_MODES.REPLY);
      dispatch(togglePrivateMessage(!!opensOnCall));
    } else {
      setReplyEditorMode(REPLY_EDITOR_MODES.NOTE);
      dispatch(togglePrivateMessage(true));
      dispatch(setQuoteMessage(null));
    }
  }, [canSendReply, opensOnCall, dispatch]);

  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidHide', () => Keyboard.dismiss());
    return () => subscription.remove();
  }, []);

  // Clear quote state when switching conversations to prevent cross-conversation replies
  useEffect(() => {
    dispatch(setQuoteMessage(null));
  }, [conversationId, dispatch]);

  // The bottom inset gives way to the keyboard as it opens, since the keyboard height
  // already covers the home indicator or navigation bar.
  const animatedInputWrapperStyle = useAnimatedStyle(
    () => ({
      marginBottom: bottom * (1 - keyboardProgress.value),
    }),
    [bottom],
  );

  const handleShowAddMenuOption = () => {
    if (isAddMenuOptionSheetOpen) {
      hapticSelection?.();
      (textInputRef as React.RefObject<TextInput | null>).current?.focus();
    } else {
      Keyboard.dismiss();
      hapticSelection?.();
      setIsCopilotMenuOpen(false);
      setAddMenuOptionSheetState(true);
    }
  };

  const handleCopilotAction = (actionKey: CopilotActionKey) => {
    setIsCopilotMenuOpen(false);
    copilotAbortRef.current?.abort();
    dispatch(setOriginalContent(messageContent));
    const promise = dispatch(
      executeCopilotAction({ actionKey, content: messageContent, conversationId }),
    );
    copilotAbortRef.current = promise;
    promise.unwrap().catch((err: { name?: string }) => {
      if (err?.name === 'AbortError') return;
      showRequestFailure(err, i18n.t('COPILOT.GENERATION_FAILED'));
    });
  };

  const handleCopilotChangeTone = () => {
    toneSelectionSheetRef.current?.present();
  };

  const handleToneSelected = (tone: CopilotActionKey) => {
    setIsCopilotMenuOpen(false);
    copilotAbortRef.current?.abort();
    dispatch(setOriginalContent(messageContent));
    const promise = dispatch(
      executeCopilotAction({ actionKey: tone, content: messageContent, conversationId }),
    );
    copilotAbortRef.current = promise;
    promise.unwrap().catch((err: { name?: string }) => {
      if (err?.name === 'AbortError') return;
      showRequestFailure(err, i18n.t('COPILOT.GENERATION_FAILED'));
    });
  };

  const handleCopilotAccept = () => {
    dispatch(setMessageContent(generatedContent));
    dispatch(resetCopilot());
  };

  const handleCopilotDiscard = () => {
    copilotAbortRef.current?.abort();
    dispatch(setMessageContent(originalContent));
    dispatch(resetCopilot());
  };

  const handleCopilotFollowUp = (message: string) => {
    if (followUpContext && message.trim().length > 0) {
      copilotAbortRef.current?.abort();
      const promise = dispatch(sendCopilotFollowUp({ followUpContext, message, conversationId }));
      copilotAbortRef.current = promise;
      promise.unwrap().catch((err: { name?: string }) => {
        if (err?.name === 'AbortError') return;
        showRequestFailure(err, i18n.t('COPILOT.FOLLOW_UP_FAILED'));
      });
      setCopilotFollowUpText('');
    }
  };

  const setReplyToInPayload = (messagePayload: SendMessagePayload) => {
    if (quoteMessage?.id && !isPrivate) {
      return {
        ...messagePayload,
        contentAttributes: {
          ...messagePayload.contentAttributes,
          inReplyTo: quoteMessage.id,
        },
      };
    }
    return messagePayload;
  };

  const getMessagePayload = (message: string, audioFile: AttachmentFile | null) => {
    let updatedMessage = message;
    if (isPrivate) {
      const regex = /@\[([\w\s]+)\]\((\d+)\)/g;
      updatedMessage = message.replace(
        regex,
        '[@$1](mention://user/$2/' + encodeURIComponent('$1') + ')',
      );
    } else if (inbox?.channelType === INBOX_TYPES.WHATSAPP) {
      updatedMessage = separateBoldItalic(message);
    }

    let messagePayload = {
      conversationId,
      message: updatedMessage,
      private: isPrivate,
      sender: {
        id: userId ?? 0,
        thumbnail: userThumbnail ?? '',
        name: userName ?? '',
      },
      files: [],
    } as SendMessagePayload;

    messagePayload = setReplyToInPayload(messagePayload);

    if (audioFile) {
      messagePayload.file = audioFile;
    }

    if (attachedFiles && attachedFiles.length) {
      // messagePayload.files = [];
      // TODO: Implement this
      // attachedFiles.forEach(attachment => {
      //   if (globalConfig.directUploadsEnabled) {
      //     messagePayload.files.push(attachment.blobSignedId);
      //   } else {
      //     messagePayload.files.push(attachment.resource.file);
      //   }
      // });
      // TODO: Add support for multiple files later
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      messagePayload.file = attachedFiles[0];
    }

    // TODO: Implement this
    if (ccEmails && !isPrivate) {
      messagePayload.ccEmails = ccEmails;
    }

    if (bccEmails && !isPrivate) {
      messagePayload.bccEmails = bccEmails;
    }

    if (toEmails && !isPrivate) {
      messagePayload.toEmails = toEmails;
    }

    return messagePayload;
  };

  const onRecordingComplete = async (audioFile: AttachmentFile | null) => {
    confirmOnSendReply(audioFile);
  };

  const confirmOnSendReply = (audioFile: AttachmentFile | null) => {
    hapticSelection?.();
    if (textInputRef && 'current' in textInputRef && textInputRef.current) {
      (textInputRef.current as TextInput).clear();
    }

    // const isOnWhatsApp =
    //   isATwilioWhatsAppChannel(inbox) ||
    //   isAWhatsAppCloudChannel(inbox) ||
    //   is360DialogWhatsAppChannel(inbox?.channelType);

    AnalyticsHelper.track(CONVERSATION_EVENTS.SENT_MESSAGE);

    const undefinedVariables = getAllUndefinedVariablesInMessage({
      message: messageContent,
      variables: messageVariables,
    });

    if (undefinedVariables.length > 0) {
      const undefinedVariablesCount = undefinedVariables.length > 1 ? undefinedVariables.length : 1;
      const undefinedVariablesText = undefinedVariables.join(', ');
      const undefinedVariablesMessage = `You have ${undefinedVariablesCount} undefined variable(s) in your message: ${undefinedVariablesText}. Please check and try again with valid variables.`;
      Alert.alert(undefinedVariablesMessage);
    } else {
      const messagePayload = getMessagePayload(messageContent, audioFile);
      sendMessage(messagePayload);
    }
    // TODO: Implement this once we have add the support for multiple attachments
    // https://github.com/chatwoot/chatwoot/pull/6125
    // https://github.com/chatwoot/chatwoot/pull/6428
    // if (isOnWhatsApp && !isPrivate) {
    // sendMessageAsMultipleMessages(messageContent);
    // }
  };

  const sendMessage = (messagePayload: SendMessagePayload) => {
    dispatch(conversationActions.sendMessage(messagePayload));
    dispatch(resetSentMessage());
    dispatch(setMessageContent(''));
    dispatch(clearEmailRecipients());
    if (isComposer) closeComposer();
    messageListRef?.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const shouldShowFileUpload =
    inbox &&
    (isAWebWidgetInbox(inbox) ||
      isAFacebookInbox(inbox) ||
      isAWhatsAppChannel(inbox) ||
      isAPIInbox(inbox) ||
      isASmsInbox(inbox) ||
      isAnEmailChannel(inbox) ||
      isATelegramChannel(inbox) ||
      isALineChannel(inbox) ||
      isAnInstagramChannel(inbox));

  const maxLength = () => {
    if (isPrivate) {
      return MESSAGE_MAX_LENGTH.GENERAL;
    }
    if (isAFacebookInbox(inbox)) {
      return MESSAGE_MAX_LENGTH.FACEBOOK;
    }
    if (isAWhatsAppChannel(inbox)) {
      return MESSAGE_MAX_LENGTH.TWILIO_WHATSAPP;
    }
    if (isASmsInbox(inbox)) {
      return MESSAGE_MAX_LENGTH.TWILIO_SMS;
    }
    if (isAnEmailChannel(inbox)) {
      return MESSAGE_MAX_LENGTH.EMAIL;
    }
    return MESSAGE_MAX_LENGTH.GENERAL;
  };

  const audioFormat = (): VoiceContainer => {
    if (isAWhatsAppChannel(inbox) || isATelegramChannel(inbox) || isAnInstagramChannel(inbox)) {
      return 'audio/m4a';
    }
    return 'audio/wav';
  };

  const onSelectCannedResponse = (cannedResponse: CannedResponse) => {
    const updatedContent = replaceMessageVariables({
      message: cannedResponse.content,
      variables: messageVariables,
    });
    AnalyticsHelper.track(CONVERSATION_EVENTS.INSERTED_A_CANNED_RESPONSE);
    dispatch(setMessageContent(updatedContent));
  };

  const onPressVoiceRecordIcon = () => {
    Keyboard.dismiss();
    setAddMenuOptionSheetState(false);
    setIsVoiceRecorderOpen(true);
  };

  const recorderRef = useRef<AudioRecorderHandle>(null);
  const [isHoldingMic, setIsHoldingMic] = useState(false);
  const holdOffset = useSharedValue(0);

  const closeVoiceRecorder = () => {
    setIsHoldingMic(false);
    setIsVoiceRecorderOpen(false);
  };

  const startHoldRecording = () => {
    if (isVoiceRecorderOpen) return;
    hapticSelection?.();
    setAddMenuOptionSheetState(false);
    setIsHoldingMic(true);
    setIsVoiceRecorderOpen(true);
  };

  const lockHoldRecording = () => {
    hapticSelection?.();
    Keyboard.dismiss();
    setIsHoldingMic(false);
  };

  const endHoldRecording = async (outcome: HoldOutcome) => {
    if (!recorderRef.current) {
      closeVoiceRecorder();
      return;
    }
    await recorderRef.current.finishHold(outcome);
    setIsHoldingMic(false);
  };

  const [selectedText, setSelectedText] = useState<TextRange | null>(null);
  const [formattedSelection, setFormattedSelection] = useState<TextRange | null>(null);
  const showsFormatBar = !!selectedText && !isPrivate && isAWhatsAppChannel(inbox);

  const formatSelection = (format: WhatsAppFormat) => {
    if (!selectedText) return;
    const formatted = applyWhatsAppFormat(messageContent, selectedText, format);
    if (formatted.text.length > maxLength()) return;
    dispatch(setMessageContent(formatted.text));
    setSelectedText(formatted.selection);
    setFormattedSelection(formatted.selection);
  };

  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const openCamera = () => {
    Keyboard.dismiss();
    hapticSelection?.();
    setAddMenuOptionSheetState(false);
    setIsCameraOpen(true);
  };

  const isComposerEmpty = messageContent.length === 0 && attachmentsLength === 0;

  const receiveMedia = (assets: Asset[]) => {
    const accepted = assets.filter(asset => assetWithinUploadLimit(asset, uploadLimit));
    if (accepted.length < assets.length) showFileSizeLimit(uploadLimit);
    if (accepted.length === 0) return;
    if (isComposer || !isComposerEmpty) {
      dispatch(updateAttachments(accepted.slice(0, 1)));
      return;
    }
    accepted.forEach(asset => {
      AnalyticsHelper.track(CONVERSATION_EVENTS.SENT_MESSAGE);
      sendMessage(getMessagePayload('', attachmentFileFromAsset(asset)));
    });
  };

  const selectAttachment = (key: AttachmentKey) => {
    if (key === 'camera') {
      openCamera();
      return;
    }
    hapticSelection?.();
    setAddMenuOptionSheetState(false);
    if (key === 'photos') void handleOpenPhotosLibrary(receiveMedia);
    if (key === 'attach_file') void handleAttachFile(dispatch, uploadLimit);
    if (key === 'whatsapp_templates') whatsAppTemplatesSheetRef.current?.present();
    if (key === 'macros') openMacros();
  };

  const openMacros = () => {
    if (splitView) splitView.openMacros();
    else if (iosStyle) navigation.navigate('MacrosScreen', { conversationId });
    else macrosListSheetRef.current?.present();
  };

  const sendFromCamera = (assets: Asset[]) => {
    setIsCameraOpen(false);
    receiveMedia(assets);
  };

  const shouldShowCannedResponses = messageContent?.charAt(0) === '/';

  if (iosStyle && !isComposer && isComposeColumnOpen) return null;

  if (inbox && isAWhatsAppChannel(inbox) && !canReply) {
    const closed = (
      <ReplyWindowClosed onSendTemplate={() => whatsAppTemplatesSheetRef.current?.present()} />
    );
    if (isComposer) {
      return <View style={tailwind.style('flex-1')}>{closed}</View>;
    }
    return (
      <AnimatedKeyboardStickyView
        style={[tailwind.style('bg-transparent'), animatedInputWrapperStyle]}>
        {closed}
      </AnimatedKeyboardStickyView>
    );
  }

  if (isComposer) {
    const canSend = messageContent.trim().length > 0 || attachmentsLength > 0;
    const canTogglePrivate = replyEditorMode === REPLY_EDITOR_MODES.REPLY;
    return (
      <KeyboardAvoidingView
        behavior="padding"
        style={tailwind.style('flex-1', isPrivate ? 'bg-amber-50' : 'bg-white')}>
        <PaneHeader
          title={i18n.t(
            isPrivate ? 'CONVERSATION.COMPOSE.PRIVATE_NOTE' : 'CONVERSATION.COMPOSE.REPLY',
          )}
          left={
            <GlassCircleButton
              icon={<CloseIcon stroke={tailwind.color('text-gray-950')} strokeWidth={1.5} />}
              onPress={closeComposer}
              accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
            />
          }
          right={
            <GlassPillButton
              label={i18n.t('CONVERSATION.COMPOSE.SEND')}
              onPress={() => confirmOnSendReply(null)}
              disabled={!canSend || isCopilotActive}
            />
          }
        />
        {conversation?.canReply && conversation.replyWindowExpiresAt ? (
          <ReplyWindowCountdown
            conversationId={conversation.id}
            expiresAt={conversation.replyWindowExpiresAt}
            showLabel={!isPrivate}
          />
        ) : null}
        {shouldShowReplyHeader && (
          <ReplyEmailHead
            ccEmails={ccEmails}
            bccEmails={bccEmails}
            toEmails={toEmails}
            onUpdateCC={setCCEmails}
            onUpdateBCC={setBCCEmails}
            onUpdateTo={setToEmails}
            contactEmail={conversation?.meta?.sender?.email || undefined}
            iosStyle
          />
        )}
        {quoteMessage && !isPrivate && <QuoteReply />}
        {shouldShowCannedResponses && (
          <CannedResponses searchKey={messageContent} onSelect={onSelectCannedResponse} />
        )}
        {isCopilotActive && (
          <CopilotEditorSection
            isGenerating={isGenerating}
            generatedContent={generatedContent}
            originalContent={originalContent}
            onAccept={handleCopilotAccept}
            onDiscard={handleCopilotDiscard}
          />
        )}
        <View style={tailwind.style('flex-1 flex-row')}>
          <MessageTextInput
            composer
            iosStyle
            maxLength={maxLength()}
            replyEditorMode={replyEditorMode}
            agents={agents as Agent[]}
            messageContent={messageContent}
          />
        </View>
        {attachmentsLength > 0 ? <AttachedMedia /> : null}
        <Animated.View
          style={[
            tailwind.style('flex-row items-center gap-2 px-3 pt-2 pb-2'),
            animatedInputWrapperStyle,
          ]}>
          {isCopilotActive ? (
            <>
              <CopilotInputBar
                isGenerating={isGenerating}
                onSendFollowUp={handleCopilotFollowUp}
                onFollowUpTextChange={setCopilotFollowUpText}
              />
              <SendMessageButton
                variant="copilot"
                onPress={() => handleCopilotFollowUp(copilotFollowUpText)}
                disabled={isGenerating || copilotFollowUpText.trim().length === 0}
              />
            </>
          ) : (
            <>
              {shouldShowFileUpload && (
                <AddAttachmentMenu onMedia={receiveMedia}>
                  <ReplyGlassCircle>
                    <Icon icon={<AddIcon stroke={tailwind.color('text-gray-950')} />} size={22} />
                  </ReplyGlassCircle>
                </AddAttachmentMenu>
              )}
              <View style={tailwind.style('flex-1')} />
              {canTogglePrivate ? (
                <Pressable
                  onPress={() => dispatch(togglePrivateMessage(!isPrivate))}
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.PRIVATE_NOTE')}
                  accessibilityState={{ selected: isPrivate }}>
                  <ReplyGlassCircle>
                    <Icon size={29} icon={isPrivate ? <Locked plain /> : <Unlock />} />
                  </ReplyGlassCircle>
                </Pressable>
              ) : null}
            </>
          )}
        </Animated.View>
        <ToneSelectionSheet ref={toneSelectionSheetRef} onSelectTone={handleToneSelected} />
      </KeyboardAvoidingView>
    );
  }

  return (
    <AnimatedKeyboardStickyView
      style={[tailwind.style('bg-transparent'), animatedInputWrapperStyle]}>
      {conversation?.canReply && conversation.replyWindowExpiresAt ? (
        <ReplyWindowCountdown
          conversationId={conversation.id}
          expiresAt={conversation.replyWindowExpiresAt}
          showLabel={!isPrivate}
        />
      ) : null}
      {!canReply && inbox && conversation && (
        <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(10)}>
          <ReplyWarning inbox={inbox} conversation={conversation} />
        </Animated.View>
      )}
      {shouldShowCannedResponses && (
        <CannedResponses searchKey={messageContent} onSelect={onSelectCannedResponse} />
      )}

      <Animated.View
        layout={
          isCopilotActive
            ? undefined
            : LinearTransition.springify().mass(1).damping(29).stiffness(140)
        }
        style={[
          tailwind.style('pb-2', shouldShowReplyHeader && !iosStyle ? 'pt-0' : 'pt-2'),
          { paddingRight: paneRightInset },
        ]}>
        {quoteMessage && !isPrivate && (
          <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(10)}>
            <QuoteReply />
          </Animated.View>
        )}

        {shouldShowReplyHeader && !iosStyle && (
          <ReplyEmailHead
            ccEmails={ccEmails}
            bccEmails={bccEmails}
            toEmails={toEmails}
            onUpdateCC={setCCEmails}
            onUpdateBCC={setBCCEmails}
            onUpdateTo={setToEmails}
          />
        )}

        {typingText && <TypingIndicator typingText={typingText} />}

        {isCopilotActive && (
          <CopilotEditorSection
            isGenerating={isGenerating}
            generatedContent={generatedContent}
            originalContent={originalContent}
            onAccept={handleCopilotAccept}
            onDiscard={handleCopilotDiscard}
          />
        )}

        {isVoiceRecorderOpen ? (
          <View style={isHoldingMic ? HELD_RECORDER_STYLE : undefined}>
            <AudioRecorder
              ref={recorderRef}
              held={isHoldingMic}
              holdOffset={holdOffset}
              onRecordingComplete={onRecordingComplete}
              onDismiss={closeVoiceRecorder}
              audioFormat={audioFormat()}
            />
          </View>
        ) : null}
        {!isVoiceRecorderOpen || isHoldingMic ? (
          <Animated.View
            style={tailwind.style(
              'flex flex-row px-3 items-end z-20 relative',
              isCopilotActive && 'gap-2',
            )}>
            {!isCopilotActive && attachmentsLength === 0 && shouldShowFileUpload && (
              <AttachButton open={isAddMenuOptionSheetOpen} onPress={handleShowAddMenuOption} />
            )}
            {isCopilotActive ? (
              <>
                <CopilotInputBar
                  isGenerating={isGenerating}
                  onSendFollowUp={handleCopilotFollowUp}
                  onFollowUpTextChange={setCopilotFollowUpText}
                />
                <SendMessageButton
                  variant="copilot"
                  onPress={() => handleCopilotFollowUp(copilotFollowUpText)}
                  disabled={isGenerating || copilotFollowUpText.trim().length === 0}
                />
              </>
            ) : (
              <>
                <MessageTextInput
                  iosStyle
                  onSelectText={setSelectedText}
                  formattedSelection={formattedSelection}
                  onExpand={iosStyle && inbox && isAnEmailChannel(inbox) ? openComposer : undefined}
                  maxLength={maxLength()}
                  replyEditorMode={replyEditorMode}
                  agents={agents as Agent[]}
                  messageContent={messageContent}
                />
                {shouldShowFileUpload ? (
                  <CameraButton
                    visible={isComposerEmpty && !isTextInputFocused}
                    onPress={openCamera}
                  />
                ) : null}
                <ReplySendOrMicButton
                  showSend={!isComposerEmpty}
                  showMic={!!shouldShowFileUpload}
                  onSend={() => confirmOnSendReply(null)}
                  onMic={onPressVoiceRecordIcon}
                  isHolding={isHoldingMic}
                  holdOffset={holdOffset}
                  onHoldStart={startHoldRecording}
                  onHoldLock={lockHoldRecording}
                  onHoldEnd={endHoldRecording}
                />
              </>
            )}
            {isCopilotMenuOpen && (
              <CopilotMenu
                editorContent={messageContent}
                editorMode={replyEditorMode}
                onSelectAction={handleCopilotAction}
                onSelectChangeTone={handleCopilotChangeTone}
              />
            )}
          </Animated.View>
        ) : null}
        {showsFormatBar && !isCopilotActive && !isVoiceRecorderOpen ? (
          <WhatsAppFormatBar onFormat={formatSelection} />
        ) : null}
      </Animated.View>

      {!isCopilotActive && attachmentsLength > 0 ? <AttachedMedia /> : null}
      <AttachmentPanel
        open={isAddMenuOptionSheetOpen && !isCopilotActive}
        showTemplates={!!inbox && isAWhatsAppChannel(inbox)}
        keyboardOpening={isTextInputFocused}
        onSelect={selectAttachment}
      />

      <ToneSelectionSheet ref={toneSelectionSheetRef} onSelectTone={handleToneSelected} />
      <CameraCaptureModal
        visible={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onPicked={sendFromCamera}
      />
    </AnimatedKeyboardStickyView>
  );
};

export const ReplyBoxContainer = () => {
  return <BottomSheetContent />;
};
