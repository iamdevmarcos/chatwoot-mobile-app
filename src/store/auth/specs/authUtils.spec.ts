import { localizeProfileError, readApiMessage } from '@/store/auth/authUtils';

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

describe('localizeProfileError', () => {
  it('translates the invalid current password response', () => {
    expect(localizeProfileError('Invalid current password', 'fallback')).toBe(
      'SETTINGS.PASSWORD_CURRENT_INVALID',
    );
  });

  it('uses the fallback when the server sends no message', () => {
    expect(localizeProfileError(undefined, 'fallback')).toBe('fallback');
  });

  it('keeps an unrecognized server message', () => {
    expect(localizeProfileError('Email has already been taken', 'fallback')).toBe(
      'Email has already been taken',
    );
  });
});

describe('readApiMessage', () => {
  it('reads the error field from the response', () => {
    expect(readApiMessage({ response: { data: { error: 'Invalid current password' } } })).toBe(
      'Invalid current password',
    );
  });

  it('returns undefined when the response has no message', () => {
    expect(readApiMessage({})).toBeUndefined();
  });
});
