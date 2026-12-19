import { AxiosError } from 'axios';
import { showToast } from '@/utils/toastUtils';
import { connectivityMessage, isConnectivityError, showRequestFailure } from '@/utils/requestError';
import I18n from '@/i18n';
import type { ApiErrorResponse } from './authTypes';

const INVALID_CURRENT_PASSWORD = 'Invalid current password';

export function readApiMessage(error: unknown): string | undefined {
  const data = (
    error as { response?: { data?: { errors?: string[]; error?: string; message?: string } } }
  ).response?.data;
  return data?.errors?.[0] || data?.error || data?.message;
}

export function localizeProfileError(serverMessage: string | undefined, fallback: string): string {
  if (!serverMessage) {
    return fallback;
  }
  if (serverMessage === INVALID_CURRENT_PASSWORD) {
    return I18n.t('SETTINGS.PASSWORD_CURRENT_INVALID');
  }
  return serverMessage;
}

export const handleApiError = (error: unknown, customErrorMsg?: string) => {
  if (isConnectivityError(error)) {
    const message = showRequestFailure(error, connectivityMessage());
    return { success: false, errors: [message] };
  }

  const { response } = error as AxiosError<ApiErrorResponse>;

  // Handle specific error responses (401, 400, etc.)
  if (response?.status === 401 || response?.status === 400) {
    const { errors } = response.data;
    if (errors?.[0]) {
      showToast({ message: errors[0] });
      return { success: false, errors };
    }

    // If no errors array, check for error field
    const responseData = response.data as unknown as { error?: string };
    if (responseData?.error) {
      const errorMessage = responseData.error;
      showToast({ message: errorMessage });
      return { success: false, errors: [errorMessage] };
    }
  }

  const message = customErrorMsg || I18n.t('ERRORS.COMMON_ERROR');
  showToast({ message });
  return { success: false, errors: [message] };
};
