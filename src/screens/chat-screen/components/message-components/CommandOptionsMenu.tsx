import { useTailwind } from '@/theme/useTailwind';
import { useSplitView } from '@/navigation/split/SplitViewContext';
import React, { useMemo } from 'react';
import { Platform, Pressable, Text } from 'react-native';
import {
  pick,
  types as documentPickerTypes,
  errorCodes as documentPickerErrorCodes,
  isErrorWithCode,
  type DocumentPickerResponse,
} from '@react-native-documents/picker';
import type { Asset } from 'react-native-image-picker';
import Animated, { SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import type { AppDispatch } from '@/store';
import { updateAttachments } from '@/store/conversation/sendMessageSlice';
import { useChatWindowContext, useRefsContext } from '@/context';
import {
  AttachFileIcon,
  CameraIcon,
  MacrosIcon,
  PhotosIcon,
  WhatsAppMonochromeIcon,
} from '@/svg-icons';
import { isAWhatsAppChannel, useHaptic, useScaleAnimation } from '@/utils';
import { Icon } from '@/components-next/common';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';
import {
  assetWithinUploadLimit,
  attachmentUploadLimit,
  pickFromCamera,
  pickFromGallery,
  pickPhotosAndVideos,
} from '@/utils/conversationMediaPicker';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';

export const handleOpenPhotosLibrary = async (dispatch: AppDispatch, limitMb: number) => {
  const assets = await pickFromGallery();
  if (assets.length > 0) {
    validateFileAndSetAttachments(dispatch, assets[0], limitMb);
  }
};

export const handleLaunchCamera = async (dispatch: AppDispatch, limitMb: number) => {
  const assets = await pickFromCamera();
  if (assets.length > 0) {
    validateFileAndSetAttachments(dispatch, assets[0], limitMb);
  }
};

export const handlePickPhotosAndVideos = async (dispatch: AppDispatch, limitMb: number) => {
  const assets = await pickPhotosAndVideos();
  const accepted: Asset[] = [];
  for (const asset of assets) {
    if (assetWithinUploadLimit(asset, limitMb)) {
      accepted.push(asset);
    } else {
      showFileSizeLimit(limitMb);
    }
  }
  if (accepted.length) {
    dispatch(updateAttachments(accepted));
  }
};

/**
 * Doing this so that the our Store Object Attachments is of single type - Asset from Image Picker Library
 * The function `mapObject` takes an object of type `DocumentPickerResponse` and returns an array of
 * `Asset` objects with properties `fileName`, `fileSize`, `type`, and `uri`.
 * @param {DocumentPickerResponse} originalObject - The originalObject parameter is of type
 * DocumentPickerResponse.
 * @returns The function `mapObject` is returning an array of `Asset` objects.
 */
const mapObject = (originalObject: DocumentPickerResponse): Asset[] => {
  return [
    {
      fileName: originalObject.name || '',
      fileSize: originalObject.size || 0,
      type: originalObject.type || '',
      uri: originalObject.uri || '',
    },
  ];
};

export const handleAttachFile = async (dispatch: AppDispatch, limitMb: number) => {
  try {
    const result = await pick({
      type: [
        documentPickerTypes.allFiles,
        documentPickerTypes.images,
        documentPickerTypes.plainText,
        documentPickerTypes.audio,
        documentPickerTypes.pdf,
        documentPickerTypes.zip,
        documentPickerTypes.csv,
        documentPickerTypes.doc,
        documentPickerTypes.docx,
        documentPickerTypes.ppt,
        documentPickerTypes.pptx,
        documentPickerTypes.xls,
        documentPickerTypes.xlsx,
      ],
      presentationStyle: 'formSheet',
    });
    // TODO: Support multiple files
    const file = mapObject(result[0])[0];
    validateFileAndSetAttachments(dispatch, file, limitMb);
  } catch (err) {
    if (isErrorWithCode(err) && err.code === documentPickerErrorCodes.OPERATION_CANCELED) {
      // User cancelled the picker
    } else {
      throw err;
    }
  }
};

const ADD_MENU_OPTIONS = [
  {
    id: 'photos',
    icon: <PhotosIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.PHOTOS',
    handlePress: handleOpenPhotosLibrary,
  },
  {
    id: 'camera',
    icon: <CameraIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.CAMERA',
    handlePress: handleLaunchCamera,
  },
  {
    id: 'attach_file',
    icon: <AttachFileIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.ATTACH_FILE',
    handlePress: handleAttachFile,
  },
  {
    id: 'macros',
    icon: <MacrosIcon />,
    titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.MACROS',
    handlePress: () => {},
  },
];

const TEMPLATES_MENU_OPTION = {
  id: 'whatsapp_templates',
  icon: <WhatsAppMonochromeIcon />,
  titleKey: 'CONVERSATION_ATTACHMENT.OPTIONS.WHATSAPP_TEMPLATES',
  handlePress: () => {},
};

const showFileSizeLimit = (limitMb: number) =>
  showToast({ message: i18n.t('CONVERSATION.FILE_SIZE_LIMIT', { size: limitMb }) });

export const validateFileAndSetAttachments = async (
  dispatch: AppDispatch,
  attachment: Asset,
  limitMb: number,
) => {
  if (assetWithinUploadLimit(attachment, limitMb)) {
    dispatch(updateAttachments([attachment]));
  } else {
    showFileSizeLimit(limitMb);
  }
};

type MenuOptionProps = {
  index: number;
  menuOption: (typeof ADD_MENU_OPTIONS)[0];
  uploadLimit: number;
};

const MenuOption = (props: MenuOptionProps) => {
  const tailwind = useTailwind();
  const { index, menuOption, uploadLimit } = props;
  const dispatch = useAppDispatch();
  const { macrosListSheetRef, whatsAppTemplatesSheetRef } = useRefsContext();
  const splitView = useSplitView();

  const { animatedStyle, handlers } = useScaleAnimation();
  const hapticSelection = useHaptic();

  const handlePress = () => {
    hapticSelection?.();
    menuOption?.handlePress(dispatch, uploadLimit);
    if (menuOption.id === 'macros') {
      if (splitView) splitView.openMacros();
      else macrosListSheetRef.current?.present();
    }
    if (menuOption.id === 'whatsapp_templates') {
      whatsAppTemplatesSheetRef.current?.present();
    }
  };

  return (
    <Animated.View style={[tailwind.style('mb-3'), animatedStyle]}>
      <Pressable onPress={handlePress} {...handlers}>
        <Animated.View key={index} style={[tailwind.style('flex-row items-center justify-start')]}>
          <Animated.View style={tailwind.style('p-2')}>
            <Icon icon={menuOption.icon} size={24} />
          </Animated.View>
          <Text
            style={tailwind.style(
              'text-base font-inter-normal-20 leading-[18px] tracking-[0.24px] text-gray-950 pl-5',
            )}>
            {i18n.t(menuOption.titleKey)}
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
};

export const CommandOptionsMenu = () => {
  const tailwind = useTailwind();
  const { bottom } = useSafeAreaInsets();
  const isAndroid = Platform.OS === 'android';
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const inboxId = conversation?.inboxId;
  const inbox = useAppSelector(state => (inboxId ? selectInboxById(state, inboxId) : undefined));

  const menuOptions = useMemo(() => {
    if (inbox && isAWhatsAppChannel(inbox)) {
      return [...ADD_MENU_OPTIONS, TEMPLATES_MENU_OPTION];
    }
    return ADD_MENU_OPTIONS;
  }, [inbox]);

  const perItemHeight = isAndroid ? 53 : 44;
  const containerHeight = perItemHeight * menuOptions.length + (bottom === 0 ? 16 : bottom);

  return (
    <Animated.View
      entering={SlideInDown.springify().mass(1).damping(29).stiffness(140)}
      exiting={SlideOutDown.springify().mass(1).damping(29).stiffness(140)}
      style={tailwind.style('mx-1 pt-2 items-start', `h-[${containerHeight}px]`)}>
      {menuOptions.map((menuOption, index) => {
        return (
          <MenuOption
            key={menuOption.id}
            {...{ menuOption, index }}
            uploadLimit={attachmentUploadLimit(inbox)}
          />
        );
      })}
    </Animated.View>
  );
};
