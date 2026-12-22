import { Alert, Linking, Platform } from 'react-native';
import {
  type Asset,
  type CameraOptions,
  type ImageLibraryOptions,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';

import { MAXIMUM_FILE_UPLOAD_SIZE, MAXIMUM_FILE_UPLOAD_SIZE_TWILIO_SMS_CHANNEL } from '@/constants';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';
import type { Inbox } from '@/types/Inbox';
import { findFileSize } from '@/utils/fileUtils';
import { isATwilioSMSChannel } from '@/utils/inboxUtils';

const UNKNOWN_FILE_TYPE = 'application/octet-stream';

const LIBRARY_OPTIONS: ImageLibraryOptions = {
  mediaType: 'mixed',
  selectionLimit: 4,
  quality: 1,
  presentationStyle: 'fullScreen',
};

const CAMERA_OPTIONS: CameraOptions = {
  mediaType: 'mixed',
  quality: 1,
  saveToPhotos: true,
  presentationStyle: 'fullScreen',
};

export function attachmentUploadLimit(inbox: Inbox | undefined): number {
  return isATwilioSMSChannel(inbox)
    ? MAXIMUM_FILE_UPLOAD_SIZE_TWILIO_SMS_CHANNEL
    : MAXIMUM_FILE_UPLOAD_SIZE;
}

export function assetWithinUploadLimit(
  asset: Asset,
  limitMb: number = MAXIMUM_FILE_UPLOAD_SIZE,
): boolean {
  const { fileSize } = asset;
  if (fileSize === undefined) {
    return true;
  }
  return findFileSize(fileSize) <= limitMb;
}

export function attachmentFileFromAsset(asset: Asset): AttachmentFile {
  const uri = asset.uri ?? '';
  return {
    uri,
    type: asset.type ?? UNKNOWN_FILE_TYPE,
    fileName: asset.fileName ?? uri.split('/').pop() ?? '',
    fileSize: asset.fileSize,
  };
}

export function filterValidMediaAssets(assets: Asset[]): Asset[] {
  return assets.filter(asset => assetWithinUploadLimit(asset));
}

export function isVideoAsset(asset: Asset): boolean {
  const type = asset.type?.toLowerCase() ?? '';
  if (type.startsWith('video/')) {
    return true;
  }
  const name = asset.fileName?.toLowerCase() ?? asset.uri?.toLowerCase() ?? '';
  return /\.(mp4|mov|m4v|webm|avi|mkv)$/.test(name);
}

function permissionDeniedAlert(kind: 'camera' | 'library') {
  const body =
    kind === 'camera'
      ? 'Ative o acesso à câmera nas configurações do celular para tirar fotos ou gravar vídeos.'
      : 'Ative o acesso às fotos nas configurações do celular para escolher mídia da galeria.';
  Alert.alert('Permissão necessária', body, [
    { text: 'Agora não', style: 'cancel' },
    { text: 'Abrir configurações', onPress: () => void Linking.openSettings() },
  ]);
}

function pickerErrorAlert(message?: string | null) {
  Alert.alert('Não foi possível abrir a mídia', message ?? 'Tente de novo em instantes.');
}

async function ensureCameraPermission(): Promise<boolean> {
  const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
  const status = await request(permission);
  if (status === RESULTS.GRANTED) {
    return true;
  }
  if (status === RESULTS.BLOCKED || status === RESULTS.DENIED) {
    permissionDeniedAlert('camera');
  }
  return false;
}

export async function pickFromCamera(): Promise<Asset[]> {
  const allowed = await ensureCameraPermission();
  if (!allowed) {
    return [];
  }
  const result = await launchCamera(CAMERA_OPTIONS);
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    pickerErrorAlert(result.errorMessage);
    return [];
  }
  return result.assets ?? [];
}

export async function pickFromGallery(): Promise<Asset[]> {
  const result = await launchImageLibrary(LIBRARY_OPTIONS);
  if (result.didCancel) {
    return [];
  }
  if (result.errorCode) {
    if (result.errorCode === 'permission') {
      permissionDeniedAlert('library');
    } else {
      pickerErrorAlert(result.errorMessage);
    }
    return [];
  }
  return result.assets ?? [];
}

export async function pickPhotosAndVideos(): Promise<Asset[]> {
  return filterValidMediaAssets(await pickFromGallery());
}
