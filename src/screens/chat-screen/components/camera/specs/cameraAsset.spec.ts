import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library/legacy';

import {
  assetFromPicture,
  assetFromRecentMedia,
  assetFromRecording,
  type RecentMedia,
  renameExtension,
} from '../cameraAsset';

const mockManipulate = jest.fn();

jest.mock('expo-file-system/legacy', () => ({ getInfoAsync: jest.fn() }));
jest.mock('expo-media-library/legacy', () => ({ getAssetInfoAsync: jest.fn() }));
jest.mock('expo-image-manipulator', () => ({
  SaveFormat: { JPEG: 'jpeg' },
  ImageManipulator: { manipulate: (uri: string) => mockManipulate(uri) },
}));

const getInfo = jest.mocked(FileSystem.getInfoAsync);
const getAssetInfo = jest.mocked(MediaLibrary.getAssetInfoAsync);

const photo = (filename: string): RecentMedia => ({
  id: '7',
  uri: 'ph://7',
  filename,
  mediaType: 'photo',
  duration: 0,
});

function resolvePhoto(localUri: string | undefined) {
  getAssetInfo.mockResolvedValue({ localUri } as MediaLibrary.AssetInfo);
}

describe('cameraAsset', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getInfo.mockResolvedValue({ exists: true, size: 2048 } as FileSystem.FileInfo);
    mockManipulate.mockReturnValue({
      renderAsync: async () => ({ saveAsync: async () => ({ uri: 'file:///cache/new.jpg' }) }),
    });
  });

  it('describes the captured picture as a jpeg with its size', async () => {
    const asset = await assetFromPicture({ uri: 'file:///cache/a.jpg', width: 3, height: 4 });
    expect(asset).toEqual({
      uri: 'file:///cache/a.jpg',
      width: 3,
      height: 4,
      type: 'image/jpeg',
      fileName: 'a.jpg',
      fileSize: 2048,
    });
  });

  it('describes a recorded video with its type and size', async () => {
    await expect(assetFromRecording('file:///cache/Camera/clip.mov')).resolves.toEqual({
      uri: 'file:///cache/Camera/clip.mov',
      type: 'video/quicktime',
      fileName: 'clip.mov',
      fileSize: 2048,
    });
  });

  it('sends a png from the gallery untouched and drops the ios fragment', async () => {
    resolvePhoto('file:///photos/print.PNG#metadata');
    const asset = await assetFromRecentMedia(photo('print.PNG'));
    expect(asset).toMatchObject({
      uri: 'file:///photos/print.PNG',
      type: 'image/png',
      fileName: 'print.png',
    });
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('converts an iphone heic photo to jpeg', async () => {
    resolvePhoto('file:///photos/IMG_1.HEIC');
    const asset = await assetFromRecentMedia(photo('IMG_1.HEIC'));
    expect(mockManipulate).toHaveBeenCalledWith('file:///photos/IMG_1.HEIC');
    expect(asset).toMatchObject({
      uri: 'file:///cache/new.jpg',
      type: 'image/jpeg',
      fileName: 'IMG_1.jpg',
    });
  });

  it('rejects a photo that has no local file', async () => {
    resolvePhoto(undefined);
    await expect(assetFromRecentMedia(photo('IMG_2.HEIC'))).rejects.toThrow('media-unavailable');
  });

  it('uses the android file directly without reading its location data', async () => {
    const asset = await assetFromRecentMedia({
      ...photo('minha foto.jpg'),
      uri: 'file:///DCIM/minha foto.jpg',
    });
    expect(getAssetInfo).not.toHaveBeenCalled();
    expect(asset).toMatchObject({ uri: 'file:///DCIM/minha%20foto.jpg', type: 'image/jpeg' });
  });

  it('rejects a photo whose file no longer exists', async () => {
    getInfo.mockResolvedValue({ exists: false } as FileSystem.FileInfo);
    await expect(
      assetFromRecentMedia({ ...photo('a.jpg'), uri: 'file:///DCIM/a.jpg' }),
    ).rejects.toThrow('media-unavailable');
  });

  it('sends a video as it is, with its type and length', async () => {
    resolvePhoto('file:///videos/IMG_3.MOV');
    const asset = await assetFromRecentMedia({
      ...photo('IMG_3.MOV'),
      mediaType: 'video',
      duration: 42,
    });
    expect(asset).toEqual({
      uri: 'file:///videos/IMG_3.MOV',
      type: 'video/quicktime',
      fileName: 'IMG_3.MOV',
      fileSize: 2048,
      duration: 42,
    });
    expect(mockManipulate).not.toHaveBeenCalled();
  });

  it('rejects a video that has no local file', async () => {
    resolvePhoto(undefined);
    await expect(
      assetFromRecentMedia({ ...photo('IMG_4.MOV'), mediaType: 'video' }),
    ).rejects.toThrow('media-unavailable');
  });

  it('adds the extension when the name has none', () => {
    expect(renameExtension('foto', 'jpg')).toBe('foto.jpg');
  });
});
