import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  check,
  checkNotifications,
  request,
  requestNotifications,
  RESULTS,
} from 'react-native-permissions';

import { requestStartupPermissions, requestStartupPermissionsOnce } from '../startupPermissions';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    IOS: {
      MICROPHONE: 'ios.microphone',
      CAMERA: 'ios.camera',
      PHOTO_LIBRARY: 'ios.photo',
    },
    ANDROID: {
      RECORD_AUDIO: 'android.record',
      CAMERA: 'android.camera',
      BLUETOOTH_CONNECT: 'android.bluetooth',
    },
  },
  RESULTS: {
    UNAVAILABLE: 'unavailable',
    BLOCKED: 'blocked',
    DENIED: 'denied',
    GRANTED: 'granted',
    LIMITED: 'limited',
  },
  check: jest.fn(),
  request: jest.fn(),
  checkNotifications: jest.fn(),
  requestNotifications: jest.fn(),
}));

const checkMock = check as jest.Mock;
const requestMock = request as jest.Mock;
const checkNotificationsMock = checkNotifications as jest.Mock;
const requestNotificationsMock = requestNotifications as jest.Mock;

describe('requestStartupPermissions', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    checkMock.mockReset();
    requestMock.mockReset();
    checkNotificationsMock.mockReset();
    requestNotificationsMock.mockReset();
    checkMock.mockResolvedValue(RESULTS.DENIED);
    requestMock.mockResolvedValue(RESULTS.GRANTED);
    checkNotificationsMock.mockResolvedValue({ status: RESULTS.DENIED });
    requestNotificationsMock.mockResolvedValue({ status: RESULTS.GRANTED });
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue('17.0');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('asks for notifications, microphone, camera and photos on the first iOS open', async () => {
    await requestStartupPermissionsOnce();

    expect(requestNotificationsMock).toHaveBeenCalledWith(['alert', 'sound', 'badge']);
    expect(requestMock).toHaveBeenNthCalledWith(1, 'ios.microphone');
    expect(requestMock).toHaveBeenNthCalledWith(2, 'ios.camera');
    expect(requestMock).toHaveBeenNthCalledWith(3, 'ios.photo');
    expect(await AsyncStorage.getItem('startupPermissionsRequested')).toBe('yes');
  });

  it('does not ask again after the first open', async () => {
    await AsyncStorage.setItem('startupPermissionsRequested', 'yes');

    await requestStartupPermissionsOnce();

    expect(checkNotificationsMock).not.toHaveBeenCalled();
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('skips permissions that were already decided', async () => {
    checkNotificationsMock.mockResolvedValue({ status: RESULTS.GRANTED });
    checkMock.mockImplementation(async (permission: string) =>
      permission === 'ios.camera' ? RESULTS.BLOCKED : RESULTS.GRANTED,
    );

    await requestStartupPermissions();

    expect(requestNotificationsMock).not.toHaveBeenCalled();
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('leaves the first-open flag unset when a prompt fails', async () => {
    requestNotificationsMock.mockRejectedValue(new Error('prompt failed'));

    await expect(requestStartupPermissionsOnce()).rejects.toThrow('prompt failed');
    expect(await AsyncStorage.getItem('startupPermissionsRequested')).toBeNull();
  });

  it('asks for microphone, camera and bluetooth on Android 12 or newer', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(33);

    await requestStartupPermissions();

    expect(requestMock).toHaveBeenNthCalledWith(1, 'android.record');
    expect(requestMock).toHaveBeenNthCalledWith(2, 'android.camera');
    expect(requestMock).toHaveBeenNthCalledWith(3, 'android.bluetooth');
  });

  it('skips bluetooth on older Android', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(28);

    await requestStartupPermissions();

    expect(requestMock).toHaveBeenCalledTimes(2);
    expect(requestMock).not.toHaveBeenCalledWith('android.bluetooth');
  });
});
