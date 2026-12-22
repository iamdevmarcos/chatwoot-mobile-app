import { photosAccessFrom } from '../useCaptureAccess';

jest.mock('expo-camera', () => ({ Camera: {} }));
jest.mock('expo-media-library/legacy', () => ({}));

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
