import axios from 'axios';
import { Platform } from 'react-native';

import { apiRoutes, routeConfig } from '@/api/routes';
import { apiService } from '@/services/APIService';
import type { User } from '@/types/User';
import type {
  AuthHeaders,
  LoginPayload,
  LoginResponse,
  LoginApiResponse,
  SessionConflictResponse,
  MfaRequiredResponse,
  MfaSetupRequiredResponse,
  MfaVerificationPayload,
  ResetPasswordPayload,
  ResetPasswordResponse,
  AvailabilityPayload,
  ProfileResponse,
  SetActiveAccountPayload,
  SsoAuthPayload,
  SsoAuthResponse,
  WorkPreferencesPayload,
  ProfileAvatarFile,
  ProfileUpdatePayload,
  PasswordUpdatePayload,
} from './authTypes';
import { parseDeviceSessions, type DeviceSession } from '@/store/sessions/sessionRegistry';

export type SessionCheck = 'valid' | 'unauthorized' | 'offline';

const SESSION_CHECK_TIMEOUT_MS = 8000;

const authHeadersFrom = (headers: { [key: string]: unknown }): AuthHeaders => {
  const read = (key: string) => {
    const value = headers[key];
    return typeof value === 'string' ? value : '';
  };
  const expiry = read('expiry');
  return {
    'access-token': read('access-token'),
    uid: read('uid'),
    client: read('client'),
    ...(expiry ? { expiry } : {}),
  };
};

const readSessionConflict = (error: unknown): SessionConflictResponse | null => {
  if (!axios.isAxiosError(error) || error.response?.status !== 409) {
    return null;
  }
  const data = error.response.data as { session_conflict?: boolean; disconnects_web?: boolean };
  if (!data?.session_conflict) {
    return null;
  }
  return { session_conflict: true, disconnects_web: Boolean(data.disconnects_web) };
};

export class AuthService {
  static async login(
    payload: LoginPayload,
  ): Promise<
    LoginResponse | MfaRequiredResponse | MfaSetupRequiredResponse | SessionConflictResponse
  > {
    const { keepSession, confirmSessionReplacement, email, password } = payload;
    const body = confirmSessionReplacement
      ? { email, password, confirm_session_replacement: true }
      : { email, password };
    const config = keepSession
      ? {
          ...routeConfig(apiRoutes.auth.signIn, { silent: true }),
          skipAuth: true,
          preserveSession: true,
        }
      : routeConfig(apiRoutes.auth.signIn);

    try {
      const response = await apiService.post<LoginApiResponse>(
        apiRoutes.auth.signIn.path,
        body,
        config,
      );

      if (response.data.mfa_setup_required) {
        return { mfa_setup_required: true };
      }

      if (response.data.mfa_required) {
        return {
          mfa_required: true,
          mfa_token: response.data.mfa_token,
          verification_channel: response.data.verification_channel ?? null,
        } as MfaRequiredResponse;
      }

      return {
        user: response.data.data,
        headers: authHeadersFrom(response.headers as { [key: string]: unknown }),
      } as LoginResponse;
    } catch (error) {
      const conflict = readSessionConflict(error);
      if (conflict) {
        return conflict;
      }
      throw error;
    }
  }

  static async verifyMfa(
    payload: MfaVerificationPayload,
  ): Promise<LoginResponse | MfaSetupRequiredResponse> {
    const response = await apiService.post<LoginApiResponse>(
      apiRoutes.auth.signIn.path,
      payload,
      routeConfig(apiRoutes.auth.signIn),
    );

    // A redeemed device-verification code on an enforcing account still ends in the
    // setup challenge rather than a session.
    if (response.data.mfa_setup_required) {
      return { mfa_setup_required: true };
    }

    return {
      user: response.data.data as User,
      headers: authHeadersFrom(response.headers as { [key: string]: unknown }),
    };
  }
  static async signOut(headers?: AuthHeaders): Promise<void> {
    await apiService.delete(apiRoutes.auth.signOut.path, {
      ...routeConfig(apiRoutes.auth.signOut, { silent: true }),
      ...(headers ? { authHeaders: headers, preserveSession: true } : {}),
    });
  }

  static async validateSession(headers?: AuthHeaders): Promise<SessionCheck> {
    try {
      await apiService.get(apiRoutes.auth.validateToken.path, {
        ...routeConfig(apiRoutes.auth.validateToken, {
          silent: true,
          timeout: SESSION_CHECK_TIMEOUT_MS,
        }),
        ...(headers ? { authHeaders: headers, preserveSession: true } : {}),
      });
      return 'valid';
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return 'unauthorized';
      }
      return 'offline';
    }
  }

  static async deviceSessions(headers?: AuthHeaders): Promise<DeviceSession[]> {
    const response = await apiService.get<unknown>(apiRoutes.profile.sessions.path, {
      ...routeConfig(apiRoutes.profile.sessions, { silent: true }),
      ...(headers ? { authHeaders: headers, preserveSession: true } : {}),
    });
    return parseDeviceSessions(response.data);
  }

  static async getProfile(): Promise<ProfileResponse> {
    const response = await apiService.get<ProfileResponse>(
      apiRoutes.profile.show.path,
      routeConfig(apiRoutes.profile.show),
    );
    return response.data;
  }
  static async resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    const response = await apiService.post<ResetPasswordResponse>(
      apiRoutes.auth.password.path,
      payload,
      routeConfig(apiRoutes.auth.password),
    );
    return response.data;
  }
  static async updateProfile(payload: ProfileUpdatePayload): Promise<User> {
    const { avatar, profile } = payload;
    if (!avatar) {
      const response = await apiService.put<User>(
        apiRoutes.profile.update.path,
        { profile },
        routeConfig(apiRoutes.profile.update, { silent: true }),
      );
      return response.data;
    }

    const formData = new FormData();
    (Object.keys(profile) as (keyof typeof profile)[]).forEach(key => {
      const value = profile[key];
      if (value !== undefined) {
        formData.append(`profile[${key}]`, value);
      }
    });
    formData.append('profile[avatar]', {
      uri: avatar.uri,
      name: avatar.fileName,
      type: avatar.type,
    } as unknown as Blob);

    const response = await apiService.put<User>(apiRoutes.profile.update.path, formData, {
      ...routeConfig(apiRoutes.profile.update, { silent: true }),
      headers: {
        'Content-Type': Platform.OS === 'ios' ? avatar.type : 'multipart/form-data',
      },
    });
    return response.data;
  }

  static async updatePassword(payload: PasswordUpdatePayload): Promise<User> {
    const response = await apiService.put<User>(
      apiRoutes.profile.update.path,
      payload,
      routeConfig(apiRoutes.profile.update, { silent: true }),
    );
    return response.data;
  }

  static async updateProfileAvatar(file: ProfileAvatarFile): Promise<User> {
    const formData = new FormData();
    formData.append('profile[avatar]', {
      uri: file.uri,
      name: file.fileName,
      type: file.type,
    } as unknown as Blob);

    const response = await apiService.put<User>(apiRoutes.profile.update.path, formData, {
      ...routeConfig(apiRoutes.profile.update, { silent: true }),
      headers: {
        'Content-Type': Platform.OS === 'ios' ? file.type : 'multipart/form-data',
      },
    });
    return response.data;
  }

  static async deleteProfileAvatar(): Promise<User> {
    const response = await apiService.delete<User>(
      apiRoutes.profile.deleteAvatar.path,
      routeConfig(apiRoutes.profile.deleteAvatar, { silent: true }),
    );
    return response.data;
  }

  static async updateAvailability(payload: AvailabilityPayload): Promise<ProfileResponse> {
    const response = await apiService.post<ProfileResponse>(
      apiRoutes.profile.availability.path,
      payload,
      routeConfig(apiRoutes.profile.availability),
    );
    return response.data;
  }

  static async updateWorkPreferences(payload: WorkPreferencesPayload): Promise<ProfileResponse> {
    const response = await apiService.post<ProfileResponse>(
      apiRoutes.profile.workPreferences.path,
      payload,
      routeConfig(apiRoutes.profile.workPreferences),
    );
    return response.data;
  }

  static async setActiveAccount(payload: SetActiveAccountPayload): Promise<ProfileResponse> {
    const response = await apiService.put<ProfileResponse>(
      apiRoutes.profile.setActiveAccount.path,
      payload,
      routeConfig(apiRoutes.profile.setActiveAccount),
    );
    return response.data;
  }

  static async loginWithSso(payload: SsoAuthPayload): Promise<SsoAuthResponse> {
    const response = await apiService.post<{ data: User }>(
      apiRoutes.auth.signIn.path,
      payload,
      routeConfig(apiRoutes.auth.signIn),
    );
    return {
      user: response.data.data,
      headers: {
        'access-token': response.headers['access-token'],
        uid: response.headers.uid,
        client: response.headers.client,
      },
    };
  }
}
