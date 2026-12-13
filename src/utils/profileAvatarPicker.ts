import { Alert, Linking } from 'react-native';
import {
  type Asset,
  type ImageLibraryOptions,
  launchImageLibrary,
} from 'react-native-image-picker';

import { findFileSize } from '@/utils/fileUtils';
import { pickFromCamera } from '@/utils/conversationMediaPicker';

const PHOTO_LIBRARY_OPTIONS: ImageLibraryOptions = {
  mediaType: 'photo',
  selectionLimit: 1,
  quality: 0.85 as ImageLibraryOptions['quality'],
  presentationStyle: 'fullScreen',
};

export type ProfileAvatarAsset = {
  uri: string;
  fileName: string;
  type: string;
};

function isPhotoAsset(asset: Asset): boolean {
  const type = asset.type?.toLowerCase() ?? '';
  if (type.startsWith('image/')) {
    return true;
  }
  const name = asset.fileName?.toLowerCase() ?? asset.uri?.toLowerCase() ?? '';
  return /\.(jpe?g|png|gif|webp|heic|heif)$/.test(name);
}

const MAXIMUM_AVATAR_UPLOAD_SIZE = 20;

function assetWithinUploadLimit(asset: Asset): boolean {
  const { fileSize } = asset;
  if (fileSize === undefined) {
    return true;
  }
  return findFileSize(fileSize) <= MAXIMUM_AVATAR_UPLOAD_SIZE;
}

function toProfileAvatarAsset(asset: Asset): ProfileAvatarAsset | null {
  if (!asset.uri || !isPhotoAsset(asset) || !assetWithinUploadLimit(asset)) {
    return null;
  }
  const fileName = asset.fileName?.trim() || `avatar-${Date.now()}.jpg`;
  const type = asset.type?.trim() || 'image/jpeg';
  return { uri: asset.uri, fileName, type };
}

function libraryPermissionAlert() {
  Alert.alert('Permissão necessária', 'Ative o acesso às fotos para escolher uma imagem.', [
    { text: 'Agora não', style: 'cancel' },
    { text: 'Abrir configurações', onPress: () => void Linking.openSettings() },
  ]);
}

export async function pickProfilePhotoFromLibrary(): Promise<ProfileAvatarAsset | null> {
  const result = await launchImageLibrary(PHOTO_LIBRARY_OPTIONS);
  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    if (result.errorCode === 'permission') {
      libraryPermissionAlert();
    }
    return null;
  }
  const asset = result.assets?.[0];
  return asset ? toProfileAvatarAsset(asset) : null;
}

export async function pickProfilePhotoFromCamera(): Promise<ProfileAvatarAsset | null> {
  const assets = await pickFromCamera();
  const asset = assets[0];
  return asset ? toProfileAvatarAsset(asset) : null;
}
