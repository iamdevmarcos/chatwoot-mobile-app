import type { Account } from '@/types/Account';
import type { User } from '@/types/User';
import type { AuthHeaders } from '@/store/auth/authTypes';

export type SessionPlatform = 'web' | 'mobile' | 'unknown';

export type DeviceSession = {
  platform: SessionPlatform;
  expiry: number;
};

export type SavedSession = {
  user: User;
  headers: AuthHeaders;
  status: 'active' | 'expired';
  otherSessions: DeviceSession[];
};

export type AccountListRow =
  | { kind: 'section'; key: string; id: 'on-device' | 'workspaces' }
  | { kind: 'session'; key: string; session: SavedSession }
  | { kind: 'add'; key: 'add' }
  | { kind: 'workspace'; key: string; account: Account }
  | { kind: 'empty'; key: 'empty-workspaces' };

const PLATFORMS: SessionPlatform[] = ['web', 'mobile', 'unknown'];

export function publicUser(user: User): User {
  return {
    id: user.id,
    name: user.name,
    account_id: user.account_id,
    accounts: user.accounts ?? [],
    email: user.email,
    display_name: user.display_name ?? null,
    message_signature: user.message_signature ?? null,
    pubsub_token: user.pubsub_token,
    avatar_url: user.avatar_url,
    available_name: user.available_name,
    role: user.role,
    identifier_hash: user.identifier_hash,
    availability: user.availability,
    thumbnail: user.thumbnail,
    availability_status: user.availability_status,
    type: user.type,
  };
}

export function isPastExpiry(expiry: string | undefined, now: number): boolean {
  if (!expiry) {
    return false;
  }
  const seconds = Number(expiry);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return false;
  }
  return seconds * 1000 <= now;
}

export function sessionIsExpired(session: SavedSession, now: number): boolean {
  return session.status === 'expired' || isPastExpiry(session.headers.expiry, now);
}

export function openReplacements(
  sessions: SavedSession[],
  leavingUserId: number,
  now: number,
): SavedSession[] {
  return sessions.filter(
    session => session.user.id !== leavingUserId && !sessionIsExpired(session, now),
  );
}

export function unauthorizedTargetsCurrentLogin(
  requestClient: string | undefined,
  currentClient: string | undefined,
): boolean {
  if (!currentClient) {
    return false;
  }
  if (!requestClient) {
    return true;
  }
  return requestClient === currentClient;
}

export function workspaceIsOpen(account: { status?: string }): boolean {
  return account.status !== 'suspended';
}

export function hasWebSession(sessions: DeviceSession[]): boolean {
  return sessions.some(session => session.platform === 'web');
}

export function hasOtherDevice(sessions: DeviceSession[]): boolean {
  return sessions.some(session => session.platform !== 'web');
}

export function parseDeviceSessions(payload: unknown): DeviceSession[] {
  if (!payload || typeof payload !== 'object' || !('sessions' in payload)) {
    return [];
  }
  const sessions = (payload as { sessions?: unknown }).sessions;
  if (!Array.isArray(sessions)) {
    return [];
  }
  return sessions.flatMap(item => {
    if (!item || typeof item !== 'object') {
      return [];
    }
    const platform = (item as { platform?: unknown }).platform;
    const expiry = Number((item as { expiry?: unknown }).expiry);
    if (typeof platform !== 'string' || !PLATFORMS.includes(platform as SessionPlatform)) {
      return [];
    }
    if (!Number.isFinite(expiry)) {
      return [];
    }
    return [{ platform: platform as SessionPlatform, expiry }];
  });
}

export function upsertSavedSession(sessions: SavedSession[], next: SavedSession): SavedSession[] {
  const previous = sessions.find(item => item.user.id === next.user.id);
  const merged: SavedSession = {
    ...next,
    user: publicUser(next.user),
    otherSessions:
      next.otherSessions.length > 0 ? next.otherSessions : (previous?.otherSessions ?? []),
  };
  return [merged, ...sessions.filter(item => item.user.id !== next.user.id)];
}

export function sortSessions(
  sessions: SavedSession[],
  activeUserId: number | undefined,
  now: number,
) {
  return [...sessions].sort((left, right) => {
    const leftActive = left.user.id === activeUserId ? 0 : 1;
    const rightActive = right.user.id === activeUserId ? 0 : 1;
    if (leftActive !== rightActive) {
      return leftActive - rightActive;
    }
    const leftExpired = sessionIsExpired(left, now) ? 1 : 0;
    const rightExpired = sessionIsExpired(right, now) ? 1 : 0;
    return leftExpired - rightExpired;
  });
}

export function buildAccountRows(input: {
  sessions: SavedSession[];
  workspaces: Account[];
  activeUserId?: number;
  now: number;
}): AccountListRow[] {
  const sessions = sortSessions(input.sessions, input.activeUserId, input.now);
  const rows: AccountListRow[] = [{ kind: 'section', key: 'section-on-device', id: 'on-device' }];
  sessions.forEach(session => {
    rows.push({ kind: 'session', key: `session-${session.user.id}`, session });
  });
  rows.push({ kind: 'add', key: 'add' });
  rows.push({ kind: 'section', key: 'section-workspaces', id: 'workspaces' });
  if (input.workspaces.length === 0) {
    rows.push({ kind: 'empty', key: 'empty-workspaces' });
    return rows;
  }
  input.workspaces.forEach(account => {
    rows.push({ kind: 'workspace', key: `workspace-${account.id}`, account });
  });
  return rows;
}

export type ActivationGate = 'ready' | 'current' | 'expired' | 'call' | 'missing';

export function activationGate(input: {
  session: SavedSession | undefined;
  activeUserId: number | undefined;
  activeClient: string | undefined;
  now: number;
  callActive: boolean;
}): ActivationGate {
  if (!input.session) {
    return 'missing';
  }
  if (
    input.session.user.id === input.activeUserId &&
    input.session.headers.client === input.activeClient
  ) {
    return 'current';
  }
  if (sessionIsExpired(input.session, input.now)) {
    return 'expired';
  }
  if (input.callActive) {
    return 'call';
  }
  return 'ready';
}
