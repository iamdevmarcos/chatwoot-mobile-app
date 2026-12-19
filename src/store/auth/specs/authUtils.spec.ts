import { AxiosError } from 'axios';

import { handleApiError, localizeProfileError, readApiMessage } from '@/store/auth/authUtils';
import { showToast } from '@/utils/toastUtils';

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

describe('handleApiError', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('reports a dropped connection instead of the credential fallback', () => {
    const error = new AxiosError('Network Error');
    error.config = { fromApiService: true } as unknown as AxiosError['config'];

    expect(handleApiError(error, 'ERRORS.AUTH')).toEqual({
      success: false,
      errors: ['ERRORS.NETWORK'],
    });
    expect(showToast).not.toHaveBeenCalled();
  });

  it('toasts a dropped connection when the login request is silent', () => {
    const error = new AxiosError('Network Error');
    error.config = { fromApiService: true, silent: true } as unknown as AxiosError['config'];

    expect(handleApiError(error, 'ERRORS.AUTH').errors).toEqual(['ERRORS.NETWORK']);
    expect(showToast).toHaveBeenCalledWith({ message: 'ERRORS.NETWORK' });
  });

  it('keeps the credential fallback when the server rejects the login', () => {
    expect(handleApiError({ response: { status: 401, data: {} } }, 'ERRORS.AUTH')).toEqual({
      success: false,
      errors: ['ERRORS.AUTH'],
    });
    expect(showToast).toHaveBeenCalledWith({ message: 'ERRORS.AUTH' });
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
