import type { Theme } from '@/types/common/Theme';

export interface NotificationFlag {
  id: string;
  name: string;
  enabled: boolean;
}

export interface NotificationSettings {
  id: number;
  user_id: number;
  account_id: number;
  all_email_flags: string[];
  selected_email_flags: string[];
  all_push_flags: string[];
  selected_push_flags: string[];
  push_enabled: boolean;
}

export interface NotificationPreferenceInbox {
  id: number;
  name: string;
  channel_type: string;
  push_muted: boolean;
  push_unowned: boolean;
}

export interface NotificationPreferenceAccount {
  id: number;
  name: string;
  role: string;
  push_enabled: boolean;
  unowned_visible: boolean;
  all_push_flags: string[];
  selected_push_flags: string[];
  inboxes: NotificationPreferenceInbox[];
}

export interface NotificationPreferences {
  accounts: NotificationPreferenceAccount[];
}

export interface NotificationInboxPreferenceResult {
  id: number;
  push_muted: boolean;
  push_unowned: boolean;
}

export interface NotificationInboxPreferenceChange {
  push_muted?: boolean;
  push_unowned?: boolean;
}

export interface NotificationSettingsPayload {
  notification_settings: {
    selected_email_flags?: string[];
    selected_push_flags?: string[];
    push_enabled?: boolean;
  };
}

export interface InstallationUrls {
  installationUrl: string;
  webSocketUrl: string;
  baseUrl: string;
}

export interface SettingsState extends InstallationUrls {
  uiFlags: {
    isSettingUrl: boolean;
    isUpdating: boolean;
    isLocaleSet: boolean;
  };
  notificationSettings: NotificationSettings;
  localeValue: string;
  theme: Theme;
  version: string;
  pushToken: string;
}

export interface VoipPushPayload {
  subscription_type: 'apns_voip';
  subscription_attributes: {
    devicePlatform: string;
    push_token: string;
    device_id: string;
  };
}

export interface PushPayload {
  subscription_type: string;
  subscription_attributes: {
    deviceName: string;
    devicePlatform: string;
    apiLevel: string;
    brandName: string;
    buildNumber: string;
    push_token: string;
    device_id: string;
  };
}

export interface RemoveDevicePayload {
  push_token: string;
}
