import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { apiRoutes, routeConfig } from '@/api/routes';
import type {
  NotificationInboxPreferenceChange,
  NotificationInboxPreferenceResult,
  NotificationPreferences,
  NotificationSettings,
  NotificationSettingsPayload,
  PushPayload,
  VoipPushPayload,
  RemoveDevicePayload,
} from './settingsTypes';
import {
  mockGetNotificationPreferences,
  mockSetInboxPreferences,
  mockUpdateAccountNotificationSettings,
} from './notificationPreferencesMock';

export const NOTIFICATION_PREFERENCES_MOCK_ENABLED =
  __DEV__ &&
  !process.env.JEST_WORKER_ID &&
  process.env.EXPO_PUBLIC_NOTIFICATION_PREFERENCES_MOCK !== 'false';

export class SettingsService {
  static async verifyInstallationUrl(url: string): Promise<boolean> {
    try {
      await axios.get(`${url}api`);
      return true;
    } catch {
      return false;
    }
  }

  static async getNotificationSettings(): Promise<NotificationSettings> {
    const response = await apiService.get<NotificationSettings>('notification_settings');
    return response.data;
  }

  static async updateNotificationSettings(
    payload: NotificationSettingsPayload,
  ): Promise<NotificationSettings> {
    const response = await apiService.put<NotificationSettings>('notification_settings', payload);
    return response.data;
  }

  static async getNotificationPreferences(): Promise<NotificationPreferences> {
    if (NOTIFICATION_PREFERENCES_MOCK_ENABLED) {
      return mockGetNotificationPreferences();
    }
    const route = apiRoutes.notificationPreferences.show;
    const response = await apiService.get<NotificationPreferences>(
      route.path,
      routeConfig(route, { silent: true }),
    );
    return response.data;
  }

  static async setInboxPreferences({
    inboxId,
    change,
  }: {
    inboxId: number;
    change: NotificationInboxPreferenceChange;
  }): Promise<NotificationInboxPreferenceResult> {
    if (NOTIFICATION_PREFERENCES_MOCK_ENABLED) {
      return mockSetInboxPreferences({ inboxId, change });
    }
    const path = `notification_preferences/inboxes/${inboxId}`;
    const response = await apiService.patch<NotificationInboxPreferenceResult>(
      path,
      change,
      routeConfig({ path, scope: 'profile' }, { silent: true }),
    );
    return response.data;
  }

  static async updateAccountNotificationSettings({
    accountId,
    payload,
  }: {
    accountId: number;
    payload: NotificationSettingsPayload;
  }): Promise<NotificationSettings> {
    if (NOTIFICATION_PREFERENCES_MOCK_ENABLED) {
      return mockUpdateAccountNotificationSettings({ accountId, payload });
    }
    const path = `api/v1/accounts/${accountId}/notification_settings`;
    const config: AccountScopedRequestConfig = {
      ...routeConfig({ path, scope: 'root' }, { silent: true }),
      accountId,
    };
    const response = await apiService.put<NotificationSettings>(path, payload, config);
    return response.data;
  }

  static async getChatwootVersion(installationUrl: string): Promise<{ version: string }> {
    const response = await axios.get(`${installationUrl}api`);
    return response.data;
  }

  static async saveDeviceDetails(payload: PushPayload): Promise<{ fcmToken: string }> {
    const response = await apiService.post<{ fcmToken: string }>(
      'notification_subscriptions',
      payload,
    );
    return response.data;
  }

  static async saveVoipToken(payload: VoipPushPayload): Promise<void> {
    await apiService.post('notification_subscriptions', payload);
  }

  static async removeDevice(payload: RemoveDevicePayload): Promise<void> {
    await apiService.delete('notification_subscriptions', { data: payload });
  }
}
