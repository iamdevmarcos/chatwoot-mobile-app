import axios from 'axios';

import I18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';

const NETWORK_CODES = new Set([
  'ERR_NETWORK',
  'ECONNABORTED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ECONNREFUSED',
  'EAI_AGAIN',
  'ENETUNREACH',
]);

const TRANSPORT_MESSAGE =
  /network request failed|network error|unable to resolve host|failed to connect|timed out|timeout of \d+ms exceeded|connection reset|software caused connection abort|connection was lost|appears to be offline|internet connection appears to be offline|hostname could not be found/i;

type RequestMeta = {
  silent?: boolean;
  fromApiService?: boolean;
};

function errorCode(error: unknown): string {
  if (!error || typeof error !== 'object' || !('code' in error)) return '';
  const { code } = error as { code: unknown };
  return typeof code === 'string' ? code : '';
}

function errorText(error: unknown): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  if (!error || typeof error !== 'object' || !('message' in error)) return '';
  const { message } = error as { message: unknown };
  return typeof message === 'string' ? message : '';
}

function reportedMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'errors' in error) {
    const { errors } = error as { errors: unknown };
    if (Array.isArray(errors) && typeof errors[0] === 'string') return errors[0];
  }
  return errorText(error);
}

function httpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== 'object' || !('response' in error)) return undefined;
  const status = (error as { response?: { status?: unknown } }).response?.status;
  return typeof status === 'number' ? status : undefined;
}

export function connectivityMessage(): string {
  return I18n.t('ERRORS.NETWORK');
}

export function isConnectivityError(error: unknown): boolean {
  if (!error || axios.isCancel(error) || errorCode(error) === 'ERR_CANCELED') return false;
  if (reportedMessage(error) === connectivityMessage()) return true;
  if (httpStatus(error) !== undefined) return false;
  if (axios.isAxiosError(error)) return !error.response;
  if (NETWORK_CODES.has(errorCode(error))) return true;
  return TRANSPORT_MESSAGE.test(reportedMessage(error));
}

function requestMeta(error: unknown): RequestMeta | undefined {
  if (!axios.isAxiosError(error)) return undefined;
  return error.config as RequestMeta | undefined;
}

function announcedByApiInterceptor(error: unknown): boolean {
  const config = requestMeta(error);
  return config?.fromApiService === true && config.silent !== true;
}

export function failureMessage(error: unknown, fallback: string): string {
  return isConnectivityError(error) ? connectivityMessage() : fallback;
}

export function showRequestFailure(error: unknown, fallback: string): string {
  const message = failureMessage(error, fallback);
  if (!(isConnectivityError(error) && announcedByApiInterceptor(error))) {
    showToast({ message });
  }
  return message;
}
