import type { ChannelMark } from '@/screens/auth/login-preview/inboxCatalog';

export type AuthStackParamList = {
  Login: undefined;
  ResetPassword: undefined;
  ConfigureURL: undefined;
  MFAScreen: undefined;
  LoginPreview: undefined;
  ChatPreview: {
    title: string;
    initials: string;
    avatarColor: string;
    hasStatusRing: boolean;
    channelName: string;
    channelMark: ChannelMark;
  };
};