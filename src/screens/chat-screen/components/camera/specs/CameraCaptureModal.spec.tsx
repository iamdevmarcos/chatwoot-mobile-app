import React from 'react';
import { Alert } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { pickFromGallery } from '@/utils/conversationMediaPicker';

import { assetFromPicture, assetFromRecentPhoto } from '../cameraAsset';
import { CameraCaptureModal } from '../CameraCaptureModal';
import type { CameraAccess, PhotosAccess } from '../useCaptureAccess';

const mockTakePicture = jest.fn();
let mockAccess: { camera: CameraAccess; photos: PhotosAccess };

jest.mock('expo-camera', () => {
  const ReactRuntime = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const CameraView = ReactRuntime.forwardRef(
    (props: object, ref: React.Ref<{ takePictureAsync: () => Promise<unknown> }>) => {
      ReactRuntime.useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
      return <View {...props} />;
    },
  );
  return { CameraView };
});
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/theme/useTailwind', () => ({ useTailwind: () => ({ style: () => ({}) }) }));
jest.mock('@/i18n', () => ({ t: (key: string) => key }));
jest.mock('@/utils', () => ({ useHaptic: () => undefined }));
jest.mock('@/components-next/common', () => ({ Icon: () => null }));
jest.mock('@/svg-icons', () => ({ CloseIcon: () => null }));
jest.mock('@/screens/crm/components/crmUi', () => ({ ScalePressable: 'ScalePressable' }));
jest.mock('@/utils/conversationMediaPicker', () => ({ pickFromGallery: jest.fn() }));
jest.mock('../cameraAsset', () => ({
  assetFromPicture: jest.fn(),
  assetFromRecentPhoto: jest.fn(),
}));
jest.mock('../useCaptureAccess', () => ({
  useCaptureAccess: () => ({ ...mockAccess, allowPhotos: jest.fn() }),
}));
jest.mock('../useRecentPhotos', () => ({
  useRecentPhotos: () => ({
    photos: [{ id: '7', uri: 'file:///7.jpg', filename: '7.jpg' }],
    loadMore: jest.fn(),
    chooseMore: jest.fn(),
  }),
}));

const onPicked = jest.fn();
const onClose = jest.fn();
let tree: TestRenderer.ReactTestRenderer;

const byId = (testID: string) => tree.root.findAll(node => node.props.testID === testID)[0];

async function open(access: typeof mockAccess) {
  mockAccess = access;
  await act(async () => {
    tree = TestRenderer.create(
      <CameraCaptureModal visible onClose={onClose} onPicked={onPicked} />,
    );
  });
}

async function press(testID: string) {
  await act(async () => {
    byId(testID).props.onPress();
  });
}

describe('CameraCaptureModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await act(async () => tree.unmount());
  });

  it('sends the taken photo only after it is confirmed', async () => {
    const asset = { uri: 'file:///shot.jpg' };
    mockTakePicture.mockResolvedValue({ uri: 'file:///shot.jpg', width: 3, height: 4 });
    jest.mocked(assetFromPicture).mockResolvedValue(asset);
    await open({ camera: 'granted', photos: 'all' });
    expect(byId('camera-shutter').props.disabled).toBe(true);
    await act(async () => byId('camera-preview').props.onCameraReady());
    expect(byId('camera-shutter').props.disabled).toBe(false);
    await press('camera-shutter');
    expect(byId('camera-review')).toBeDefined();
    expect(onPicked).not.toHaveBeenCalled();

    await press('camera-retake');
    expect(byId('camera-review')).toBeUndefined();
    expect(onPicked).not.toHaveBeenCalled();

    await press('camera-shutter');
    const send = byId('camera-send').props.onPress;
    await act(async () => {
      send();
      send();
    });
    expect(onPicked).toHaveBeenCalledTimes(1);
    expect(onPicked).toHaveBeenCalledWith([asset]);
  });

  it('picks a recent photo with a single tap', async () => {
    const asset = { uri: 'file:///7.jpg' };
    jest.mocked(assetFromRecentPhoto).mockResolvedValue(asset);
    await open({ camera: 'granted', photos: 'all' });
    await press('camera-recent-7');
    expect(onPicked).toHaveBeenCalledWith([asset]);
  });

  it('sends everything chosen in the full gallery', async () => {
    const assets = [{ uri: 'file:///1.jpg' }, { uri: 'file:///2.jpg' }];
    jest.mocked(pickFromGallery).mockResolvedValue(assets);
    await open({ camera: 'granted', photos: 'all' });
    await press('camera-gallery');
    expect(onPicked).toHaveBeenCalledWith(assets);
  });

  it('stays open when the full gallery is cancelled', async () => {
    jest.mocked(pickFromGallery).mockResolvedValue([]);
    await open({ camera: 'granted', photos: 'all' });
    await press('camera-gallery');
    expect(onPicked).not.toHaveBeenCalled();
    expect(byId('camera-gallery').props.disabled).toBe(false);
  });

  it('warns when the recent photo cannot be read', async () => {
    jest.mocked(assetFromRecentPhoto).mockRejectedValue(new Error('photo-unavailable'));
    await open({ camera: 'granted', photos: 'all' });
    await press('camera-recent-7');
    expect(Alert.alert).toHaveBeenCalledWith('CAMERA_CAPTURE.PHOTO_FAILED');
    expect(onPicked).not.toHaveBeenCalled();
  });

  it('keeps the gallery usable when both permissions are denied', async () => {
    await open({ camera: 'denied', photos: 'denied' });
    expect(byId('camera-preview')).toBeUndefined();
    expect(byId('camera-open-settings')).toBeDefined();
    expect(byId('camera-allow-photos')).toBeDefined();
    expect(byId('camera-gallery').props.disabled).toBe(false);
  });
});
