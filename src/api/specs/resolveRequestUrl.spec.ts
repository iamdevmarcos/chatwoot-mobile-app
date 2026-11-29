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
    expect(resolveRequestUrl({ url: 'profile/avatar', accountId: 2 })).toBe('api/v1/profile/avatar');
  });

  it('leaves the path unchanged when there is no account yet', () => {
    expect(resolveRequestUrl({ url: 'auth/sign_in' })).toBe('auth/sign_in');
  });

  it('returns undefined when the request has no url', () => {
    expect(resolveRequestUrl({})).toBeUndefined();
  });
});
