import type { CameraCapturedPicture } from 'expo-camera';
import * as FileSystem from 'expo-file-system/legacy';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as MediaLibrary from 'expo-media-library/legacy';
import type { Asset } from 'react-native-image-picker';

const FILE_SCHEME = 'file://';
const JPEG_QUALITY = 0.9;
const JPEG_TYPE = 'image/jpeg';
const MP4_TYPE = 'video/mp4';
const SENDABLE_PHOTOS: Record<string, string> = {
  jpg: JPEG_TYPE,
  jpeg: JPEG_TYPE,
  png: 'image/png',
  gif: 'image/gif',
};
const VIDEO_TYPES: Record<string, string> = {
  mp4: MP4_TYPE,
  m4v: 'video/x-m4v',
  mov: 'video/quicktime',
  webm: 'video/webm',
  '3gp': 'video/3gpp',
  mkv: 'video/x-matroska',
};

export type RecentMedia = Pick<
  MediaLibrary.Asset,
  'id' | 'uri' | 'filename' | 'mediaType' | 'duration'
>;

function withoutFragment(uri: string): string {
  return uri.split('#')[0];
}

export function fileExtension(path: string): string {
  const name = path.split('/').pop() ?? '';
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

export function renameExtension(filename: string, extension: string): string {
  const dot = filename.lastIndexOf('.');
  const base = dot > 0 ? filename.slice(0, dot) : filename;
  return `${base}.${extension}`;
}

async function fileSizeOf(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists) {
    throw new Error('media-unavailable');
  }
  return info.size;
}

async function localFileOf(media: RecentMedia): Promise<string> {
  if (media.uri.startsWith(FILE_SCHEME)) {
    return encodeURI(media.uri);
  }
  const info = await MediaLibrary.getAssetInfoAsync(media.id);
  if (!info?.localUri) {
    throw new Error('media-unavailable');
  }
  return withoutFragment(info.localUri);
}

async function convertToJpeg(uri: string): Promise<string> {
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const saved = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
  return saved.uri;
}

export async function assetFromPicture(
  picture: Pick<CameraCapturedPicture, 'uri' | 'width' | 'height'>,
): Promise<Asset> {
  return {
    uri: picture.uri,
    width: picture.width,
    height: picture.height,
    type: JPEG_TYPE,
    fileName: picture.uri.split('/').pop(),
    fileSize: await fileSizeOf(picture.uri),
  };
}

export async function assetFromRecording(uri: string): Promise<Asset> {
  return {
    uri,
    type: VIDEO_TYPES[fileExtension(uri)] ?? MP4_TYPE,
    fileName: uri.split('/').pop(),
    fileSize: await fileSizeOf(uri),
  };
}

async function assetFromVideo(video: RecentMedia): Promise<Asset> {
  const uri = await localFileOf(video);
  return {
    uri,
    type: VIDEO_TYPES[fileExtension(uri)] ?? MP4_TYPE,
    fileName: video.filename,
    fileSize: await fileSizeOf(uri),
    duration: video.duration,
  };
}

async function assetFromPhoto(photo: RecentMedia): Promise<Asset> {
  const source = await localFileOf(photo);
  const extension = fileExtension(source);
  const type = SENDABLE_PHOTOS[extension];
  const uri = type ? source : await convertToJpeg(source);
  return {
    uri,
    type: type ?? JPEG_TYPE,
    fileName: renameExtension(photo.filename, type ? extension : 'jpg'),
    fileSize: await fileSizeOf(uri),
  };
}

export function assetFromRecentMedia(media: RecentMedia): Promise<Asset> {
  return media.mediaType === 'video' ? assetFromVideo(media) : assetFromPhoto(media);
}
