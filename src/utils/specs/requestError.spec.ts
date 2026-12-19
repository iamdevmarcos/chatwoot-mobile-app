import { AxiosError } from 'axios';

import { showToast } from '@/utils/toastUtils';
import { failureMessage, isConnectivityError, showRequestFailure } from '@/utils/requestError';

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

const axiosError = (
  message: string,
  extras?: { status?: number; silent?: boolean; fromApiService?: boolean },
) => {
  const error = new AxiosError(message);
  error.config = {
    silent: extras?.silent,
    fromApiService: extras?.fromApiService,
  } as unknown as AxiosError['config'];
  if (extras?.status && error.config) {
    error.response = {
      status: extras.status,
      statusText: '',
      headers: {},
      config: error.config,
      data: {},
    };
  }
  return error;
};

describe('isConnectivityError', () => {
  it('recognizes a request that never reached the server', () => {
    expect(isConnectivityError(axiosError('Network Error'))).toBe(true);
    expect(isConnectivityError(new Error('Network request failed'))).toBe(true);
    expect(isConnectivityError({ code: 'ERR_NETWORK', message: 'Network Error' })).toBe(true);
  });

  it('ignores a server response and a canceled request', () => {
    expect(isConnectivityError(axiosError('Request failed', { status: 401 }))).toBe(false);
    expect(isConnectivityError(axiosError('Request failed', { status: 500 }))).toBe(false);
    expect(isConnectivityError(new AxiosError('canceled', 'ERR_CANCELED'))).toBe(false);
    expect(isConnectivityError(new TypeError('Cannot read property of undefined'))).toBe(false);
  });
});

describe('failureMessage', () => {
  it('replaces the caller fallback when the phone is offline', () => {
    expect(failureMessage(axiosError('Network Error'), 'ERRORS.AUTH')).toBe('ERRORS.NETWORK');
  });

  it('keeps the caller fallback when the server answered', () => {
    expect(failureMessage(axiosError('Request failed', { status: 401 }), 'ERRORS.AUTH')).toBe(
      'ERRORS.AUTH',
    );
  });
});

describe('showRequestFailure', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('lets the api interceptor announce a request it already toasted', () => {
    const message = showRequestFailure(
      axiosError('Network Error', { fromApiService: true }),
      'FALLBACK',
    );
    expect(message).toBe('ERRORS.NETWORK');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('toasts when the interceptor stayed silent', () => {
    const message = showRequestFailure(
      axiosError('Network Error', { fromApiService: true, silent: true }),
      'FALLBACK',
    );
    expect(message).toBe('ERRORS.NETWORK');
    expect(showToast).toHaveBeenCalledWith({ message: 'ERRORS.NETWORK' });
  });

  it('toasts the caller fallback for a server error', () => {
    const message = showRequestFailure(axiosError('Request failed', { status: 422 }), 'FALLBACK');
    expect(message).toBe('FALLBACK');
    expect(showToast).toHaveBeenCalledWith({ message: 'FALLBACK' });
  });
});
