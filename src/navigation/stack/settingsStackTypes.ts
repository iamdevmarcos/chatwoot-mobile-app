export type SettingsStackParamList = {
  SettingsScreen: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
  MessageSignature: undefined;
  Appearance: undefined;
  Accounts: undefined;
  AddAccount: { email?: string } | undefined;
  Notifications: undefined;
  NotificationAccount: { accountId: number };
};
