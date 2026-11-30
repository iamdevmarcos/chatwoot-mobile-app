import axios from 'axios';
import { Platform } from 'react-native';

import { apiRoutes, routeConfig } from '@/api/routes';
import { apiService } from '@/services/APIService';
import type { User } from '@/types/User';
import type {
  LoginPayload,
  LoginResponse,
  LoginApiResponse,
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

export type SessionCheck = 'valid' | 'unauthorized' | 'offline';

const SESSION_CHECK_TIMEOUT_MS = 8000;

export class AuthService {
  static async login(
    credentials: LoginPayload,
  ): Promise<LoginResponse | MfaRequiredResponse | MfaSetupRequiredResponse> {
    const response = await apiService.post<LoginApiResponse>(
      apiRoutes.auth.signIn.path,
      credentials,
      routeConfig(apiRoutes.auth.signIn),
    );

    if (response.data.mfa_setup_required) {
      return { mfa_setup_required: true };
    }

    // Check if MFA is required
    if (response.data.mfa_required) {
      return {
        mfa_required: true,
        mfa_token: response.data.mfa_token,
        verification_channel: response.data.verification_channel ?? null,
      } as MfaRequiredResponse;
    }

    // Regular login response
    return {
      user: response.data.data,
      headers: {
        'access-token': response.headers['access-token'],
        uid: response.headers.uid,
        client: response.headers.client,
      },
    } as LoginResponse;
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
      headers: {
        'access-token': response.headers['access-token'],
        uid: response.headers.uid,
        client: response.headers.client,
      },
    };
  }
  static async signOut(): Promise<void> {
    await apiService.delete(
      apiRoutes.auth.signOut.path,
      routeConfig(apiRoutes.auth.signOut, { silent: true }),
    );
  }

  static async validateSession(): Promise<SessionCheck> {
    try {
      await apiService.get(
        apiRoutes.auth.validateToken.path,
        routeConfig(apiRoutes.auth.validateToken, {
          silent: true,
          timeout: SESSION_CHECK_TIMEOUT_MS,
        }),
      );
      return 'valid';
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return 'unauthorized';
      }
      return 'offline';
    }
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
