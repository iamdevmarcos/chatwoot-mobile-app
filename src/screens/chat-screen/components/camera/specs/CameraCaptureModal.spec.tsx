import React from 'react';
import { Alert, Platform } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';

import { pickFromGallery } from '@/utils/conversationMediaPicker';

import { assetFromPicture, assetFromRecentMedia, assetFromRecording } from '../cameraAsset';
import { CameraCaptureModal } from '../CameraCaptureModal';
import type { CameraAccess, PhotosAccess } from '../useCaptureAccess';
import { IOS_MODE_SETTLE_MS, MIN_RECORDING_MS } from '../useHoldToRecord';

const mockTakePicture = jest.fn();
const mockRecord = jest.fn();
const mockStopRecording = jest.fn();
const mockGetMicrophone = jest.fn();
const mockRequestMicrophone = jest.fn();
let mockAccess: { camera: CameraAccess; photos: PhotosAccess };

jest.mock('expo-camera', () => {
  const ReactRuntime = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  const CameraView = ReactRuntime.forwardRef((props: object, ref: React.Ref<object>) => {
    ReactRuntime.useImperativeHandle(ref, () => ({
      takePictureAsync: mockTakePicture,
      recordAsync: mockRecord,
      stopRecording: mockStopRecording,
    }));
    return <View {...props} />;
  });
  return {
    CameraView,
    Camera: {
      getMicrophonePermissionsAsync: () => mockGetMicrophone(),
      requestMicrophonePermissionsAsync: () => mockRequestMicrophone(),
    },
  };
});
jest.mock('expo-image', () => ({ Image: 'Image' }));
jest.mock('expo-video', () => ({ useVideoPlayer: () => ({}), VideoView: 'VideoView' }));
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
jest.mock('@/utils/conversationMediaPicker', () => ({
  pickFromGallery: jest.fn(),
  isVideoAsset: ({ type }: { type?: string }) => type === 'video/mp4',
}));
jest.mock('../cameraAsset', () => ({
  assetFromPicture: jest.fn(),
  assetFromRecentMedia: jest.fn(),
  assetFromRecording: jest.fn(),
}));
jest.mock('../useCaptureAccess', () => ({
  useCaptureAccess: () => ({ ...mockAccess, allowPhotos: jest.fn() }),
}));
jest.mock('../useRecentMedia', () => ({
  useRecentMedia: () => ({
    media: [
      { id: '7', uri: 'file:///7.jpg', filename: '7.jpg', mediaType: 'photo', duration: 0 },
      { id: '8', uri: 'file:///8.mp4', filename: '8.mp4', mediaType: 'video', duration: 75.2 },
    ],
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
    jest.mocked(assetFromRecentMedia).mockResolvedValue(asset);
    await open({ camera: 'granted', photos: 'all' });
    await press('camera-recent-7');
    expect(onPicked).toHaveBeenCalledWith([asset]);
  });

  it('shows how long a video is, and warns when it cannot be read', async () => {
    jest.mocked(assetFromRecentMedia).mockRejectedValue(new Error('media-unavailable'));
    await open({ camera: 'granted', photos: 'all' });
    expect(byId('camera-video-length').props.children).toBe('1:15');
    await press('camera-recent-8');
    expect(Alert.alert).toHaveBeenCalledWith('CAMERA_CAPTURE.VIDEO_FAILED');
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
    jest.mocked(assetFromRecentMedia).mockRejectedValue(new Error('media-unavailable'));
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

  describe('holding the shutter', () => {
    const video = { uri: 'file:///clip.mp4', type: 'video/mp4' };
    const platform = Platform.OS;
    let finishRecording: (result: { uri: string }) => void;

    beforeEach(() => {
      jest.useFakeTimers();
      Platform.OS = 'ios';
      mockGetMicrophone.mockResolvedValue({ granted: true, canAskAgain: true });
      mockRecord.mockImplementation(
        () =>
          new Promise(resolve => {
            finishRecording = resolve;
          }),
      );
      mockStopRecording.mockImplementation(() => finishRecording({ uri: video.uri }));
      jest.mocked(assetFromRecording).mockResolvedValue(video);
    });

    afterEach(() => {
      Platform.OS = platform;
      jest.useRealTimers();
    });

    const openReady = async () => {
      await open({ camera: 'granted', photos: 'all' });
      await act(async () => byId('camera-preview').props.onCameraReady());
    };
    const hold = () => act(async () => byId('camera-shutter').props.onLongPress());
    const release = () => act(async () => byId('camera-shutter').props.onPressOut());
    const wait = (ms: number) =>
      act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
      });

    it('records until the finger lifts and sends the video after it is confirmed', async () => {
      await openReady();
      await hold();
      expect(byId('camera-preview').props.mode).toBe('video');
      await wait(IOS_MODE_SETTLE_MS);
      expect(mockRecord).toHaveBeenCalledTimes(1);
      expect(byId('camera-recording-clock')).toBeDefined();
      await wait(MIN_RECORDING_MS);
      expect(mockStopRecording).not.toHaveBeenCalled();
      await release();
      await wait(0);
      expect(byId('camera-review-video')).toBeDefined();
      expect(byId('camera-preview').props.mode).toBe('picture');
      expect(onPicked).not.toHaveBeenCalled();
      await press('camera-send');
      expect(onPicked).toHaveBeenCalledWith([video]);
    });

    it('waits for the android camera to come back in video mode', async () => {
      Platform.OS = 'android';
      await openReady();
      await hold();
      expect(mockRecord).not.toHaveBeenCalled();
      await act(async () => byId('camera-preview').props.onCameraReady());
      expect(mockRecord).toHaveBeenCalledTimes(1);
    });

    it('keeps a short recording going until it can be saved', async () => {
      await openReady();
      await hold();
      await wait(IOS_MODE_SETTLE_MS);
      await release();
      await wait(MIN_RECORDING_MS - 1);
      expect(mockStopRecording).not.toHaveBeenCalled();
      await wait(1);
      expect(mockStopRecording).toHaveBeenCalledTimes(1);
    });

    it('records nothing when the finger lifts before the camera is ready', async () => {
      await openReady();
      await hold();
      await release();
      await wait(IOS_MODE_SETTLE_MS);
      expect(mockRecord).not.toHaveBeenCalled();
      expect(byId('camera-preview').props.mode).toBe('picture');
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('asks for the microphone first and records without sound when it is denied', async () => {
      mockGetMicrophone.mockResolvedValueOnce({ granted: false, canAskAgain: true });
      await openReady();
      await hold();
      expect(mockRequestMicrophone).toHaveBeenCalledTimes(1);
      expect(byId('camera-preview').props.mode).toBe('picture');
      mockGetMicrophone.mockResolvedValue({ granted: false, canAskAgain: false });
      await hold();
      await wait(IOS_MODE_SETTLE_MS);
      expect(byId('camera-preview').props.mute).toBe(true);
      expect(mockRecord).toHaveBeenCalledTimes(1);
    });

    it('warns when the recording fails', async () => {
      mockRecord.mockRejectedValue(new Error('recording-failed'));
      await openReady();
      await hold();
      await wait(IOS_MODE_SETTLE_MS);
      expect(Alert.alert).toHaveBeenCalledWith('CAMERA_CAPTURE.RECORD_FAILED');
      expect(byId('camera-review')).toBeUndefined();
    });
  });
});
