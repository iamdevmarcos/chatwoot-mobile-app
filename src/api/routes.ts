export type ApiScope = 'root' | 'profile' | 'account';

export type ApiRoute = {
  path: string;
  scope: ApiScope;
};

export const apiRoutes = {
  auth: {
    signIn: { path: 'auth/sign_in', scope: 'root' },
    signOut: { path: 'auth/sign_out', scope: 'root' },
    validateToken: { path: 'auth/validate_token', scope: 'root' },
    password: { path: 'auth/password', scope: 'root' },
  },
  profile: {
    show: { path: 'profile', scope: 'profile' },
    update: { path: 'profile', scope: 'profile' },
    deleteAvatar: { path: 'profile/avatar', scope: 'profile' },
    availability: { path: 'profile/availability', scope: 'profile' },
    setActiveAccount: { path: 'profile/set_active_account', scope: 'profile' },
    workPreferences: { path: 'profile/work_preferences', scope: 'profile' },
    sessions: { path: 'profile/sessions', scope: 'profile' },
  },
  notificationPreferences: {
    show: { path: 'notification_preferences', scope: 'profile' },
  },
} as const satisfies Record<string, Record<string, ApiRoute>>;

export const routeConfig = (route: ApiRoute, extra?: { silent?: boolean; timeout?: number }) => ({
  apiScope: route.scope,
  ...extra,
});
