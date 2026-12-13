import type { ApiScope } from './routes';

const PROFILE_ROUTES = [
  'profile',
  'profile/avatar',
  'profile/availability',
  'notification_subscriptions',
  'notification_preferences',
  'profile/set_active_account',
  'profile/work_preferences',
  'profile/sessions',
] as const;

const isNotificationPreferences = (url: string) =>
  url === 'notification_preferences' || url.startsWith('notification_preferences/');

type ResolveRequestUrlInput = {
  url?: string;
  apiScope?: ApiScope;
  accountId?: number;
};

export const resolveRequestUrl = ({
  url,
  apiScope,
  accountId,
}: ResolveRequestUrlInput): string | undefined => {
  if (url === undefined) {
    return undefined;
  }

  if (apiScope === 'root') {
    return url;
  }

  const isProfile =
    apiScope === 'profile' ||
    isNotificationPreferences(url) ||
    (PROFILE_ROUTES as readonly string[]).includes(url);

  if (accountId && !isProfile) {
    return `api/v1/accounts/${accountId}/${url}`;
  }

  if (isProfile) {
    return `api/v1/${url}`;
  }

  return url;
};
