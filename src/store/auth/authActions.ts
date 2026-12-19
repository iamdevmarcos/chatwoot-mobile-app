import { createAsyncThunk } from '@reduxjs/toolkit';
import type { User } from '@/types/User';
import { AuthService, type SessionCheck } from './authService';
import type {
  LoginPayload,
  LoginResponse,
  SessionConflictResponse,
  MfaRequiredResponse,
  MfaSetupRequiredResponse,
  MfaVerificationPayload,
  ResetPasswordPayload,
  ResetPasswordResponse,
  AvailabilityPayload,
  WorkPreferencesPayload,
  ProfileResponse,
  ProfileAvatarFile,
  ProfileUpdatePayload,
  PasswordUpdatePayload,
  ApiErrorResponse,
  SetActiveAccountPayload,
  SsoAuthPayload,
  SsoAuthResponse,
} from './authTypes';
import { handleApiError, localizeProfileError, readApiMessage } from './authUtils';
import { showRequestFailure } from '@/utils/requestError';
import I18n from '@/i18n';

const createAuthThunk = <TResponse, TPayload>(
  type: string,
  handler: (payload: TPayload) => Promise<TResponse>,
  errorMessage?: string,
) => {
  return createAsyncThunk<TResponse, TPayload, { rejectValue: ApiErrorResponse }>(
    type,
    async (payload, { rejectWithValue }) => {
      try {
        return await handler(payload);
      } catch (error) {
        return rejectWithValue(handleApiError(error, errorMessage));
      }
    },
  );
};
export const authActions = {
  login: createAuthThunk<
    LoginResponse | MfaRequiredResponse | MfaSetupRequiredResponse | SessionConflictResponse,
    LoginPayload
  >('auth/login', AuthService.login, I18n.t('ERRORS.AUTH')),

  verifyMfa: createAuthThunk<LoginResponse | MfaSetupRequiredResponse, MfaVerificationPayload>(
    'auth/verifyMfa',
    AuthService.verifyMfa,
    I18n.t('ERRORS.AUTH'),
  ),

  getProfile: createAuthThunk<ProfileResponse, void>('auth/getProfile', () =>
    AuthService.getProfile(),
  ),

  resetPassword: createAuthThunk<ResetPasswordResponse, ResetPasswordPayload>(
    'auth/resetPassword',
    AuthService.resetPassword,
  ),

  updateAvailability: createAuthThunk<ProfileResponse, AvailabilityPayload>(
    'auth/updateAvailability',
    AuthService.updateAvailability,
  ),

  updateWorkPreferences: createAuthThunk<ProfileResponse, WorkPreferencesPayload>(
    'auth/updateWorkPreferences',
    AuthService.updateWorkPreferences,
  ),

  updateProfile: createAsyncThunk<User, ProfileUpdatePayload, { rejectValue: ApiErrorResponse }>(
    'auth/updateProfile',
    async (payload, { rejectWithValue }) => {
      try {
        return await AuthService.updateProfile(payload);
      } catch (error) {
        const message = showRequestFailure(
          error,
          localizeProfileError(readApiMessage(error), I18n.t('SETTINGS.PROFILE_UPDATE_ERROR')),
        );
        return rejectWithValue({ success: false, errors: [message] });
      }
    },
  ),

  updatePassword: createAsyncThunk<User, PasswordUpdatePayload, { rejectValue: ApiErrorResponse }>(
    'auth/updatePassword',
    async (payload, { rejectWithValue }) => {
      try {
        return await AuthService.updatePassword(payload);
      } catch (error) {
        const message = showRequestFailure(
          error,
          localizeProfileError(readApiMessage(error), I18n.t('SETTINGS.PASSWORD_UPDATE_ERROR')),
        );
        return rejectWithValue({ success: false, errors: [message] });
      }
    },
  ),

  updateProfileAvatar: createAuthThunk<User, ProfileAvatarFile>(
    'auth/updateProfileAvatar',
    AuthService.updateProfileAvatar,
    I18n.t('SETTINGS.PROFILE_PICTURE_ERROR'),
  ),

  deleteProfileAvatar: createAuthThunk<User, void>(
    'auth/deleteProfileAvatar',
    () => AuthService.deleteProfileAvatar(),
    I18n.t('SETTINGS.PROFILE_PICTURE_ERROR'),
  ),

  setActiveAccount: createAuthThunk<ProfileResponse, SetActiveAccountPayload>(
    'auth/setActiveAccount',
    AuthService.setActiveAccount,
  ),

  loginWithSso: createAuthThunk<SsoAuthResponse, SsoAuthPayload>(
    'auth/loginWithSso',
    AuthService.loginWithSso,
    I18n.t('ERRORS.AUTH'),
  ),

  signOut: createAsyncThunk('auth/signOut', () => AuthService.signOut()),

  validateSession: createAsyncThunk<SessionCheck>('auth/validateSession', () =>
    AuthService.validateSession(),
  ),
};
