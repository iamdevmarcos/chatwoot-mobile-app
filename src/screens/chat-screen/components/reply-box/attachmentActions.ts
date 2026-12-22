import {
  pick,
  types as documentPickerTypes,
  errorCodes as documentPickerErrorCodes,
  isErrorWithCode,
  type DocumentPickerResponse,
} from '@react-native-documents/picker';
import type { Asset } from 'react-native-image-picker';

import i18n from '@/i18n';
import type { AppDispatch } from '@/store';
import { updateAttachments } from '@/store/conversation/sendMessageSlice';
import {
  assetWithinUploadLimit,
  pickFromCamera,
  pickFromGallery,
  pickPhotosAndVideos,
} from '@/utils/conversationMediaPicker';
import { showToast } from '@/utils/toastUtils';

export type OnMedia = (assets: Asset[]) => void;

export const handleOpenPhotosLibrary = async (onMedia: OnMedia) => {
  const assets = await pickFromGallery();
  if (assets.length > 0) onMedia(assets);
};

export const handleLaunchCamera = async (onMedia: OnMedia) => {
  const assets = await pickFromCamera();
  if (assets.length > 0) onMedia(assets);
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

export const showFileSizeLimit = (limitMb: number) =>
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
