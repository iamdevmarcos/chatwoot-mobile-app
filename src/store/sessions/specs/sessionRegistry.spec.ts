import type { Account } from '@/types/Account';
import type { User } from '@/types/User';
import type { AuthHeaders } from '@/store/auth/authTypes';

import {
  activationGate,
  buildAccountRows,
  hasWebSession,
  isPastExpiry,
  openReplacements,
  parseDeviceSessions,
  publicUser,
  sessionIsExpired,
  unauthorizedTargetsCurrentLogin,
  upsertSavedSession,
  workspaceIsOpen,
  type SavedSession,
} from '../sessionRegistry';
import sessionsReducer, {
  ensureCurrentSession,
  markClientExpired,
  markSessionExpired,
  removeSession,
} from '../sessionsSlice';

const headers = (client: string, expiry?: string): AuthHeaders => ({
  'access-token': `token-${client}`,
  uid: 'agent@example.com',
  client,
  expiry,
});

const user = (id: number, email = `agent-${id}@example.com`): User =>
  ({
    id,
    name: `Agent ${id}`,
    account_id: 10,
    accounts: [],
    email,
    pubsub_token: 'pubsub',
    avatar_url: '',
    available_name: `Agent ${id}`,
    role: 'agent',
    identifier_hash: 'hash',
    availability: 'online',
    thumbnail: '',
    availability_status: 'online',
    type: 'user',
  }) as User;

const session = (
  id: number,
  client: string,
  status: 'active' | 'expired' = 'active',
): SavedSession => ({
  user: user(id),
  headers: headers(client, '4102444800'),
  status,
  otherSessions: [],
});

const workspace = (id: number, status = 'active'): Account =>
  ({
    id,
    name: `Workspace ${id}`,
    role: 'agent',
    status,
  }) as Account;

describe('session registry', () => {
  const now = Date.parse('2026-06-01T00:00:00Z');

  it('stores the person without the api token or billing payload', () => {
    const saved = publicUser({
      ...user(1),
      access_token: 'secret-api-token',
      gia_data: { note: 'private' },
      billing_data: { plan: 'pro' },
    } as User);

    expect(saved.email).toBe('agent-1@example.com');
    expect(saved).not.toHaveProperty('access_token');
    expect(saved).not.toHaveProperty('gia_data');
    expect(saved).not.toHaveProperty('billing_data');
  });

  it('keeps a second login and replaces the token of the same person', () => {
    const first = upsertSavedSession([], session(1, 'phone-a'));
    const both = upsertSavedSession(first, session(2, 'phone-b'));
    const replaced = upsertSavedSession(both, {
      ...session(1, 'phone-c'),
      otherSessions: [],
    });

    expect(replaced.map(item => item.user.id)).toEqual([1, 2]);
    expect(replaced[0].headers.client).toBe('phone-c');
  });

  it('keeps later open logins and skips the one that is leaving or expired', () => {
    expect(
      openReplacements(
        [session(2, 'newer'), session(1, 'older', 'expired'), session(3, 'rest')],
        2,
        now,
      ).map(item => item.user.id),
    ).toEqual([3]);
  });

  it('treats a 401 as the current login only when the client matches', () => {
    expect(unauthorizedTargetsCurrentLogin('phone', 'phone')).toBe(true);
    expect(unauthorizedTargetsCurrentLogin(undefined, 'phone')).toBe(true);
    expect(unauthorizedTargetsCurrentLogin('old', 'phone')).toBe(false);
    expect(unauthorizedTargetsCurrentLogin('phone', undefined)).toBe(false);
  });

  it('treats a past expiry or a rejected token as expired', () => {
    expect(isPastExpiry('1', now)).toBe(true);
    expect(isPastExpiry('4102444800', now)).toBe(false);
    expect(isPastExpiry(undefined, now)).toBe(false);
    expect(sessionIsExpired(session(1, 'phone', 'expired'), now)).toBe(true);
    expect(
      sessionIsExpired(
        { ...session(1, 'phone'), headers: headers('phone', '1'), status: 'active' },
        now,
      ),
    ).toBe(true);
  });

  it('ignores a session list that is not the device summary', () => {
    expect(parseDeviceSessions(null)).toEqual([]);
    expect(parseDeviceSessions({ sessions: [{ platform: 'token', expiry: 1 }] })).toEqual([]);
    expect(
      parseDeviceSessions({
        sessions: [
          { platform: 'web', expiry: 10 },
          { platform: 'mobile', expiry: 20 },
        ],
      }),
    ).toEqual([
      { platform: 'web', expiry: 10 },
      { platform: 'mobile', expiry: 20 },
    ]);
    expect(hasWebSession([{ platform: 'web', expiry: 10 }])).toBe(true);
    expect(hasWebSession([{ platform: 'unknown', expiry: 10 }])).toBe(false);
  });

  it('scrolls every workspace and keeps a suspended one visible', () => {
    const rows = buildAccountRows({
      sessions: [session(2, 'b'), session(1, 'a')],
      workspaces: [workspace(3), workspace(4, 'suspended')],
      activeUserId: 1,
      now,
    });

    expect(rows.map(row => row.kind)).toEqual([
      'section',
      'session',
      'session',
      'add',
      'section',
      'workspace',
      'workspace',
    ]);
    expect(rows[1]).toMatchObject({ kind: 'session', session: { user: { id: 1 } } });
    expect(workspaceIsOpen(workspace(4, 'suspended'))).toBe(false);
    expect(workspaceIsOpen(workspace(3))).toBe(true);
  });

  it('blocks a switch while a call is up and when the saved token is dead', () => {
    expect(
      activationGate({
        session: session(2, 'other'),
        activeUserId: 1,
        activeClient: 'current',
        now,
        callActive: true,
      }),
    ).toBe('call');
    expect(
      activationGate({
        session: session(2, 'other', 'expired'),
        activeUserId: 1,
        activeClient: 'current',
        now,
        callActive: false,
      }),
    ).toBe('expired');
    expect(
      activationGate({
        session: session(1, 'current'),
        activeUserId: 1,
        activeClient: 'current',
        now,
        callActive: false,
      }),
    ).toBe('current');
    expect(
      activationGate({
        session: undefined,
        activeUserId: 1,
        activeClient: 'current',
        now,
        callActive: false,
      }),
    ).toBe('missing');
  });
});

describe('sessions reducer', () => {
  it('drops only the removed login and marks the rejected client expired', () => {
    const start = sessionsReducer(
      undefined,
      ensureCurrentSession({ user: user(1), headers: headers('phone-a') }),
    );
    const withSecond = sessionsReducer(
      start,
      ensureCurrentSession({ user: user(2), headers: headers('phone-b') }),
    );

    const expired = sessionsReducer(withSecond, markClientExpired({ client: 'phone-a' }));
    expect(expired.sessions.find(item => item.user.id === 1)?.status).toBe('expired');
    expect(expired.sessions.find(item => item.user.id === 2)?.status).toBe('active');

    const removed = sessionsReducer(expired, removeSession({ userId: 2 }));
    expect(removed.sessions.map(item => item.user.id)).toEqual([1]);
    expect(sessionsReducer(removed, markSessionExpired({ userId: 1 })).sessions[0].status).toBe(
      'expired',
    );
  });

  it('does not create a session from a login that still needs a choice', () => {
    const state = sessionsReducer(undefined, {
      type: 'auth/login/fulfilled',
      payload: { session_conflict: true, disconnects_web: true },
    });

    expect(state.sessions).toEqual([]);
  });
});
