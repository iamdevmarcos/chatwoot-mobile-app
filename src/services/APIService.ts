import axios, {
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { resolveRequestUrl } from '@/api/resolveRequestUrl';
import type { ApiScope } from '@/api/routes';
import type { AuthHeaders } from '@/store/auth/authTypes';
import { unauthorizedTargetsCurrentLogin } from '@/store/sessions/sessionRegistry';
import { getStore } from '@/store/storeAccessor';
import I18n from '@/i18n';
import { connectivityMessage, isConnectivityError } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

// True when a request was made for an account other than the one now active (e.g. it was
// in flight when the user switched accounts), so its response/error should be ignored.
const isForPreviousAccount = (url?: string): boolean => {
  const requestedAccountId = url?.match(/accounts\/(\d+)\//)?.[1];
  const activeAccountId = getStore().getState().auth.user?.account_id;
  return Boolean(
    requestedAccountId && activeAccountId && Number(requestedAccountId) !== Number(activeAccountId),
  );
};

const CLIENT_NAME = 'Chatwoot Mobile';
const CLIENT_VERSION = Constants.expoConfig?.version ?? 'unknown';

function deviceHeaders(): Record<string, string> {
  const platform = Platform.OS;
  const osVersion = String(Device.osVersion ?? Platform.Version);
  const model = Device.modelName ?? 'Unknown';
  return {
    'X-Chatwoot-Client-Name': CLIENT_NAME,
    'X-Chatwoot-Client-Version': CLIENT_VERSION,
    'X-Chatwoot-Platform': platform,
    'X-Chatwoot-Platform-Version': osVersion,
    'X-Chatwoot-Device-Model': model,
    'User-Agent': `${CLIENT_NAME}/${CLIENT_VERSION} (${platform} ${osVersion}; ${model})`,
  };
}

export type AccountScopedRequestConfig = AxiosRequestConfig & {
  accountId?: number;
  quietStatuses?: number[];
  apiScope?: ApiScope;
  silent?: boolean;
  fromApiService?: boolean;
  skipAuth?: boolean;
  preserveSession?: boolean;
  authHeaders?: AuthHeaders;
};

const readHeader = (headers: AxiosRequestConfig['headers'], name: string): string | undefined => {
  if (!headers) {
    return undefined;
  }
  const reader = headers as { get?: (key: string) => unknown };
  const value =
    typeof reader.get === 'function'
      ? reader.get(name)
      : (headers as Record<string, unknown>)[name];
  return typeof value === 'string' && value ? value : undefined;
};

const namesItsAccount = (config?: AxiosRequestConfig) =>
  !!(config as AccountScopedRequestConfig | undefined)?.accountId;

class APIService {
  private static instance: APIService;
  private api = axios.create();

  private constructor() {
    Object.assign(this.api.defaults.headers.common, deviceHeaders());
    this.setupInterceptors();
  }

  public static getInstance(): APIService {
    if (!APIService.instance) {
      APIService.instance = new APIService();
    }
    return APIService.instance;
  }

  private getHeaders(config?: AccountScopedRequestConfig) {
    if (config?.skipAuth) {
      return {};
    }
    const headers = config?.authHeaders ?? getStore().getState().auth.headers;
    if (!headers) return {};

    return {
      'access-token': headers['access-token'],
      uid: headers.uid,
      client: headers.client,
    };
  }

  private setupInterceptors() {
    this.api.interceptors.request.use(
      async (config: AxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
        const scoped = config as AccountScopedRequestConfig;
        scoped.fromApiService = true;
        const headers = this.getHeaders(scoped);
        const store = getStore();
        const state = store.getState();
        config.baseURL = state.settings?.installationUrl;
        const accountId = scoped.accountId ?? state.auth.user?.account_id;
        config.url = resolveRequestUrl({
          url: config.url,
          apiScope: scoped.apiScope,
          accountId,
        });
        return {
          ...config,
          headers: {
            ...config.headers,
            ...headers,
          },
        } as InternalAxiosRequestConfig;
      },
      (error: AxiosError) => Promise.reject(error),
    );

    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        // Drop responses for a previous account so stale data can't repopulate the UI.
        if (!namesItsAccount(response.config) && isForPreviousAccount(response.config.url)) {
          return Promise.reject(
            new axios.CanceledError('Ignoring response for a previous account'),
          );
        }
        return response;
      },
      async (error: AxiosError) => {
        if (axios.isCancel(error)) {
          return Promise.reject(error);
        }
        // Ignore errors for a previous account before global handling (avoids a stale 401
        // logging out or a stale error toast for the account just switched away from).
        if (!namesItsAccount(error.config) && isForPreviousAccount(error.config?.url)) {
          return Promise.reject(new axios.CanceledError('Ignoring error for a previous account'));
        }
        const scoped = error.config as AccountScopedRequestConfig | undefined;
        if (isConnectivityError(error)) {
          if (!scoped?.silent) {
            showToast({ message: connectivityMessage() });
          }
          return Promise.reject(error);
        }
        if (error.response?.status === 401) {
          const store = getStore();
          const client = readHeader(error.config?.headers, 'client');
          if (client) {
            store.dispatch({ type: 'sessions/markClientExpired', payload: { client } });
          }
          const currentClient = store.getState().auth.headers?.client;
          if (!scoped?.preserveSession && unauthorizedTargetsCurrentLogin(client, currentClient)) {
            void import('@/store/sessions/sessionHandoff').then(({ handoffDeadSession }) => {
              void handoffDeadSession(store.dispatch, client);
            });
          }
        } else if (!scoped?.silent) {
          const quiet = scoped?.quietStatuses;
          if (!quiet?.includes(error.response?.status ?? -1)) {
            showToast({ message: I18n.t('ERRORS.COMMON_ERROR') });
          }
        }
        return Promise.reject(error);
      },
    );
  }

  public async get<T>(url: string, config?: AxiosRequestConfig) {
    return this.api.get<T>(url, config);
  }
  public async post<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig) {
    return this.api.post<T>(url, data, config);
  }

  public async put<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig) {
    return this.api.put<T>(url, data, config);
  }

  public async patch<T, D = unknown>(url: string, data?: D, config?: AxiosRequestConfig) {
    return this.api.patch<T>(url, data, config);
  }

  public async delete<T>(url: string, config?: AxiosRequestConfig) {
    return this.api.delete<T>(url, config);
  }
}

export const apiService = APIService.getInstance();
