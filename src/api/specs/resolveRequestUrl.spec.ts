import { resolveRequestUrl } from '@/api/resolveRequestUrl';

describe('resolveRequestUrl', () => {
  it('keeps auth routes on the host root even when an account is active', () => {
    expect(
      resolveRequestUrl({
        url: 'auth/sign_out',
        apiScope: 'root',
        accountId: 1,
      }),
    ).toBe('auth/sign_out');
  });

  it('prefixes profile routes with api/v1', () => {
    expect(resolveRequestUrl({ url: 'profile', apiScope: 'profile', accountId: 1 })).toBe(
      'api/v1/profile',
    );
  });

  it('prefixes account routes with the active account', () => {
    expect(resolveRequestUrl({ url: 'conversations', apiScope: 'account', accountId: 4 })).toBe(
      'api/v1/accounts/4/conversations',
    );
  });

  it('still treats legacy profile paths as profile routes when no scope is set', () => {
    expect(resolveRequestUrl({ url: 'profile/availability', accountId: 2 })).toBe(
      'api/v1/profile/availability',
    );
    expect(resolveRequestUrl({ url: 'profile/avatar', accountId: 2 })).toBe(
      'api/v1/profile/avatar',
    );
  });

  it('leaves the path unchanged when there is no account yet', () => {
    expect(resolveRequestUrl({ url: 'auth/sign_in' })).toBe('auth/sign_in');
  });

  it('returns undefined when the request has no url', () => {
    expect(resolveRequestUrl({})).toBeUndefined();
  });

  it('keeps notification preferences on the user route', () => {
    expect(resolveRequestUrl({ url: 'notification_preferences', accountId: 4 })).toBe(
      'api/v1/notification_preferences',
    );
    expect(resolveRequestUrl({ url: 'notification_preferences/inboxes/10', accountId: 4 })).toBe(
      'api/v1/notification_preferences/inboxes/10',
    );
  });

  it('keeps an explicit account url when the scope is root', () => {
    expect(
      resolveRequestUrl({
        url: 'api/v1/accounts/9/notification_settings',
        apiScope: 'root',
        accountId: 4,
      }),
    ).toBe('api/v1/accounts/9/notification_settings');
  });
});
