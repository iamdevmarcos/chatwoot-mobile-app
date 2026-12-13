import axios from 'axios';

import { AuthService } from '@/store/auth/authService';
import { apiService } from '@/services/APIService';
import { mockUser } from './authMockData';
jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
}));

jest.mock('@/i18n', () => ({
  t: (key: string) => key,
}));

jest.mock('@/utils/toastUtils', () => ({
  showToast: jest.fn(),
}));

jest.mock('@/services/APIService', () => ({
  apiService: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('AuthService', () => {
  const mockHeaders = {
    'access-token': 'token',
    uid: 'uid',
    client: 'client',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('login', () => {
    it('should make a POST request to login endpoint', async () => {
      const credentials = { email: 'test@example.com', password: 'password' };
      const mockResponse = {
        data: { data: mockUser },
        headers: mockHeaders,
      };

      (apiService.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.login(credentials);

      expect(apiService.post).toHaveBeenCalledWith('auth/sign_in', credentials, {
        apiScope: 'root',
      });
      expect(result).toEqual({
        user: mockUser,
        headers: mockHeaders,
      });
    });

    it('returns a setup marker without a session when the account enforces MFA', async () => {
      const credentials = { email: 'test@example.com', password: 'password' };
      (apiService.post as jest.Mock).mockResolvedValueOnce({
        status: 206,
        data: {
          mfa_setup_required: true,
          mfa_setup_token: 'setup-token',
          secret: 'secret',
          error: 'Your account requires two-factor authentication.',
        },
        headers: {},
      });

      const result = await AuthService.login(credentials);

      expect(result).toEqual({ mfa_setup_required: true });
    });

    it('keeps the current session when adding an account and reports a web conflict', async () => {
      const credentials = {
        email: 'other@example.com',
        password: 'password',
        keepSession: true,
      };
      const conflict = {
        isAxiosError: true,
        response: {
          status: 409,
          data: { session_conflict: true, disconnects_web: true },
        },
      };
      (apiService.post as jest.Mock).mockRejectedValueOnce(conflict);

      await expect(AuthService.login(credentials)).resolves.toEqual({
        session_conflict: true,
        disconnects_web: true,
      });
      expect(apiService.post).toHaveBeenCalledWith(
        'auth/sign_in',
        { email: credentials.email, password: credentials.password },
        { apiScope: 'root', silent: true, skipAuth: true, preserveSession: true },
      );
    });

    it('sends the confirmation when the person accepts replacing the other session', async () => {
      (apiService.post as jest.Mock).mockResolvedValueOnce({
        data: { data: mockUser },
        headers: { ...mockHeaders, expiry: '4102444800' },
      });

      const result = await AuthService.login({
        email: 'test@example.com',
        password: 'password',
        keepSession: true,
        confirmSessionReplacement: true,
      });

      expect(apiService.post).toHaveBeenCalledWith(
        'auth/sign_in',
        {
          email: 'test@example.com',
          password: 'password',
          confirm_session_replacement: true,
        },
        { apiScope: 'root', silent: true, skipAuth: true, preserveSession: true },
      );
      expect(result).toMatchObject({
        headers: { expiry: '4102444800' },
      });
    });

    it('should throw error when login fails', async () => {
      const credentials = { email: 'test@example.com', password: 'wrong' };
      const error = new Error('Invalid credentials');

      (apiService.post as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.login(credentials)).rejects.toThrow(error);
    });
  });
  describe('verifyMfa', () => {
    it('returns the user and headers once the code is accepted', async () => {
      (apiService.post as jest.Mock).mockResolvedValueOnce({
        data: { data: mockUser },
        headers: mockHeaders,
      });

      const result = await AuthService.verifyMfa({ mfa_token: 'mfa-token', otp_code: '123456' });

      expect(result).toEqual({ user: mockUser, headers: mockHeaders });
    });

    it('returns a setup marker when the account enforces MFA after device verification', async () => {
      (apiService.post as jest.Mock).mockResolvedValueOnce({
        status: 206,
        data: { mfa_setup_required: true, mfa_setup_token: 'setup-token', secret: 'secret' },
        headers: {},
      });

      const result = await AuthService.verifyMfa({
        mfa_token: 'mfa-token',
        otp_code: '123456',
        remember_device: true,
      });

      expect(result).toEqual({ mfa_setup_required: true });
    });
  });

  describe('getProfile', () => {
    it('should make a GET request to profile endpoint', async () => {
      const mockResponse = { data: mockUser };

      (apiService.get as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.getProfile();

      expect(apiService.get).toHaveBeenCalledWith('profile', { apiScope: 'profile' });
      expect(result).toEqual(mockResponse.data);
    });

    it('should throw error when getProfile fails', async () => {
      const error = new Error('Failed to fetch profile');

      (apiService.get as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.getProfile()).rejects.toThrow(error);
    });
  });

  describe('resetPassword', () => {
    it('should make a POST request to reset password endpoint', async () => {
      const payload = { email: 'test@example.com' };
      const mockResponse = { data: { message: 'Password reset email sent' } };

      (apiService.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.resetPassword(payload);

      expect(apiService.post).toHaveBeenCalledWith('auth/password', payload, { apiScope: 'root' });
      expect(result).toEqual(mockResponse.data);
    });

    it('should throw error when resetPassword fails', async () => {
      const payload = { email: 'test@example.com' };
      const error = new Error('Failed to reset password');

      (apiService.post as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.resetPassword(payload)).rejects.toThrow(error);
    });
  });

  describe('updateProfile', () => {
    const profile = { name: 'Maria', display_name: 'Mari', email: 'maria@example.com' };

    it('sends profile fields as JSON when there is no new photo', async () => {
      (apiService.put as jest.Mock).mockResolvedValueOnce({ data: { ...mockUser, ...profile } });

      const result = await AuthService.updateProfile({ profile });

      expect(apiService.put).toHaveBeenCalledWith(
        'profile',
        { profile },
        {
          apiScope: 'profile',
          silent: true,
        },
      );
      expect(result).toEqual({ ...mockUser, ...profile });
    });

    it('sends a multipart body when a photo is included', async () => {
      (apiService.put as jest.Mock).mockResolvedValueOnce({ data: mockUser });

      await AuthService.updateProfile({
        profile,
        avatar: { uri: 'file://photo.jpg', fileName: 'photo.jpg', type: 'image/jpeg' },
      });

      expect(apiService.put).toHaveBeenCalledWith(
        'profile',
        expect.any(FormData),
        expect.objectContaining({ apiScope: 'profile', silent: true }),
      );
    });

    it('rejects when the profile update fails', async () => {
      const error = new Error('profile failed');
      (apiService.put as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.updateProfile({ profile })).rejects.toThrow(error);
    });
  });

  describe('updatePassword', () => {
    const payload = {
      profile: {
        current_password: 'Oldpass1!',
        password: 'Newpass1!',
        password_confirmation: 'Newpass1!',
      },
    };

    it('sends the password change on the profile endpoint', async () => {
      (apiService.put as jest.Mock).mockResolvedValueOnce({ data: mockUser });

      const result = await AuthService.updatePassword(payload);

      expect(apiService.put).toHaveBeenCalledWith('profile', payload, {
        apiScope: 'profile',
        silent: true,
      });
      expect(result).toEqual(mockUser);
    });

    it('rejects when the password change fails', async () => {
      const error = new Error('password failed');
      (apiService.put as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.updatePassword(payload)).rejects.toThrow(error);
    });
  });

  describe('updateProfileAvatar', () => {
    it('uploads the avatar via multipart PUT on profile', async () => {
      const file = { uri: 'file://photo.jpg', fileName: 'photo.jpg', type: 'image/jpeg' };
      const mockResponse = { data: mockUser };

      (apiService.put as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.updateProfileAvatar(file);

      expect(apiService.put).toHaveBeenCalledWith(
        'profile',
        expect.any(FormData),
        expect.objectContaining({ apiScope: 'profile', silent: true }),
      );
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('deleteProfileAvatar', () => {
    it('deletes the avatar via DELETE on profile/avatar', async () => {
      const mockResponse = { data: { ...mockUser, avatar_url: '' } };

      (apiService.delete as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.deleteProfileAvatar();

      expect(apiService.delete).toHaveBeenCalledWith('profile/avatar', {
        apiScope: 'profile',
        silent: true,
      });
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('updateAvailability', () => {
    it('should make a POST request to update availability endpoint', async () => {
      const payload = { profile: { availability: 'available', account_id: '1' } };
      const mockResponse = { data: mockUser };

      (apiService.post as jest.Mock).mockResolvedValueOnce(mockResponse);

      const result = await AuthService.updateAvailability(payload);

      expect(apiService.post).toHaveBeenCalledWith('profile/availability', payload, {
        apiScope: 'profile',
      });
      expect(result).toEqual(mockResponse.data);
    });

    it('should throw error when updateAvailability fails', async () => {
      const payload = { profile: { availability: 'available', account_id: '1' } };
      const error = new Error('Failed to update availability');

      (apiService.post as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.updateAvailability(payload)).rejects.toThrow(error);
    });
  });

  describe('signOut', () => {
    it('deletes the device session on the host root', async () => {
      (apiService.delete as jest.Mock).mockResolvedValueOnce({ data: {} });

      await AuthService.signOut();

      expect(apiService.delete).toHaveBeenCalledWith('auth/sign_out', {
        apiScope: 'root',
        silent: true,
      });
    });

    it('rejects when the server refuses the sign out', async () => {
      const error = new Error('sign out failed');
      (apiService.delete as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.signOut()).rejects.toThrow(error);
    });
  });

  describe('validateSession', () => {
    it('returns valid when the cached token is accepted', async () => {
      (apiService.get as jest.Mock).mockResolvedValueOnce({ data: { success: true } });

      await expect(AuthService.validateSession()).resolves.toBe('valid');
      expect(apiService.get).toHaveBeenCalledWith('auth/validate_token', {
        apiScope: 'root',
        silent: true,
        timeout: 8000,
      });
    });

    it('returns unauthorized when the cached token is rejected', async () => {
      const error = new axios.AxiosError('unauthorized');
      error.response = {
        status: 401,
        data: {},
        statusText: 'Unauthorized',
        headers: {},
        config: { headers: {} as never },
      };
      (apiService.get as jest.Mock).mockRejectedValueOnce(error);

      await expect(AuthService.validateSession()).resolves.toBe('unauthorized');
    });

    it('keeps the cached session when the server cannot be reached', async () => {
      (apiService.get as jest.Mock).mockRejectedValueOnce(new Error('network'));

      await expect(AuthService.validateSession()).resolves.toBe('offline');
    });
  });
});
