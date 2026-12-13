import axios from 'axios';
import { apiService, type AccountScopedRequestConfig } from '@/services/APIService';
import { apiRoutes, routeConfig } from '@/api/routes';
import type {
  NotificationInboxMuteResult,
  NotificationPreferences,
  NotificationSettings,
  NotificationSettingsPayload,
  PushPayload,
  VoipPushPayload,
  RemoveDevicePayload,
} from './settingsTypes';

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
    const route = apiRoutes.notificationPreferences.show;
    const response = await apiService.get<NotificationPreferences>(
      route.path,
      routeConfig(route, { silent: true }),
    );
    return response.data;
  }

  static async setInboxPushMuted({
    inboxId,
    muted,
  }: {
    inboxId: number;
    muted: boolean;
  }): Promise<NotificationInboxMuteResult> {
    const path = `notification_preferences/inboxes/${inboxId}`;
    const response = await apiService.patch<NotificationInboxMuteResult>(
      path,
      { push_muted: muted },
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
