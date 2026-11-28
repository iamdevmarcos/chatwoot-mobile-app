import { Alert, Platform } from 'react-native';
import { check, openSettings, request, RESULTS } from 'react-native-permissions';

import { requestVoiceNoteMicrophone, showVoiceNotePermissionAlert } from '../voiceNotePermission';

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    IOS: { MICROPHONE: 'ios.microphone' },
    ANDROID: {
      RECORD_AUDIO: 'android.record',
      WRITE_EXTERNAL_STORAGE: 'android.storage',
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
  openSettings: jest.fn(() => Promise.resolve()),
}));

const checkMock = check as jest.Mock;
const requestMock = request as jest.Mock;

describe('requestVoiceNoteMicrophone', () => {
  beforeEach(() => {
    checkMock.mockReset();
    requestMock.mockReset();
    jest.replaceProperty(Platform, 'OS', 'ios');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue('17.0');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts recording permission as granted when the microphone is already allowed', async () => {
    checkMock.mockResolvedValue(RESULTS.GRANTED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('granted');
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('asks once when access has not been decided yet', async () => {
    checkMock.mockResolvedValue(RESULTS.DENIED);
    requestMock.mockResolvedValue(RESULTS.GRANTED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('granted');
    expect(requestMock).toHaveBeenCalledWith('ios.microphone');
  });

  it('does not ask again after the microphone was blocked', async () => {
    checkMock.mockResolvedValue(RESULTS.BLOCKED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('blocked');
    expect(requestMock).not.toHaveBeenCalled();
  });

  it('returns denied when the system dialog is dismissed', async () => {
    checkMock.mockResolvedValue(RESULTS.DENIED);
    requestMock.mockResolvedValue(RESULTS.DENIED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('denied');
  });

  it('also requires legacy storage on Android 9 and below', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(28);
    checkMock.mockImplementation(async (permission: string) =>
      permission === 'android.record' ? RESULTS.GRANTED : RESULTS.DENIED,
    );
    requestMock.mockResolvedValue(RESULTS.DENIED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('denied');
    expect(requestMock).toHaveBeenCalledWith('android.storage');
  });

  it('skips storage on current Android once the microphone is granted', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest.spyOn(Platform, 'Version', 'get').mockReturnValue(34);
    checkMock.mockResolvedValue(RESULTS.GRANTED);
    await expect(requestVoiceNoteMicrophone()).resolves.toBe('granted');
    expect(requestMock).not.toHaveBeenCalled();
    expect(checkMock).toHaveBeenCalledTimes(1);
  });
});

describe('showVoiceNotePermissionAlert', () => {
  beforeEach(() => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('explains a fresh denial without sending the user to settings', () => {
    showVoiceNotePermissionAlert('denied');
    expect(Alert.alert).toHaveBeenCalledWith(
      'Microfone desligado',
      'Mensagens de áudio precisam do microfone. Permita o acesso para gravar.',
      [{ text: 'OK' }],
    );
  });

  it('offers settings when the microphone stays blocked', () => {
    showVoiceNotePermissionAlert('blocked');
    const buttons = (Alert.alert as jest.Mock).mock.calls[0][2] as {
      text: string;
      onPress?: () => void;
    }[];
    expect(buttons.map(button => button.text)).toEqual(['Agora não', 'Abrir ajustes']);
    buttons[1].onPress?.();
    expect(openSettings).toHaveBeenCalled();
  });
});
