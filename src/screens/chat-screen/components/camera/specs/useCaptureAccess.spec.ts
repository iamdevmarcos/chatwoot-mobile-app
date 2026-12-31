import * as MediaLibrary from 'expo-media-library/legacy';

import { askForPhotosOnce, photosAccessFrom } from '../useCaptureAccess';

jest.mock('expo-camera', () => ({ Camera: {} }));
jest.mock('expo-media-library/legacy', () => ({
  PermissionStatus: { UNDETERMINED: 'undetermined' },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const answer = (accessPrivileges: 'all' | 'limited') =>
  ({ status: 'granted', granted: true, accessPrivileges }) as MediaLibrary.PermissionResponse;

describe('askForPhotosOnce', () => {
  beforeEach(() => jest.clearAllMocks());

  it('asks for videos when only photos were allowed before', async () => {
    jest
      .mocked(MediaLibrary.getPermissionsAsync)
      .mockImplementation(async (_, kinds) => answer(kinds?.includes('video') ? 'limited' : 'all'));
    jest.mocked(MediaLibrary.requestPermissionsAsync).mockResolvedValue(answer('all'));
    await expect(askForPhotosOnce()).resolves.toBe('all');
    expect(MediaLibrary.requestPermissionsAsync).toHaveBeenCalledWith(false, ['photo', 'video']);
  });

  it('does not insist when the person chose only some photos', async () => {
    jest.mocked(MediaLibrary.getPermissionsAsync).mockResolvedValue(answer('limited'));
    await expect(askForPhotosOnce()).resolves.toBe('limited');
    expect(MediaLibrary.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe('photosAccessFrom', () => {
  it('shows every photo with full access', () => {
    expect(photosAccessFrom({ granted: true, accessPrivileges: 'all' })).toBe('all');
  });

  it('recognises access limited to chosen photos', () => {
    expect(photosAccessFrom({ granted: true, accessPrivileges: 'limited' })).toBe('limited');
  });

  it('reports a refusal', () => {
    expect(photosAccessFrom({ granted: false, accessPrivileges: 'none' })).toBe('denied');
  });
});
