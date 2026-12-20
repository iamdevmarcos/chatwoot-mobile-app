import AsyncStorage from '@react-native-async-storage/async-storage';

import i18n from '@/i18n';
import { RecentSearches } from '@/screens/search/utils/recentSearches';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import type { AppDispatch } from '@/store';
import { AuthService } from '@/store/auth/authService';
import { logout } from '@/store/auth/authSlice';
import type { AuthHeaders } from '@/store/auth/authTypes';
import { callActions } from '@/store/call/callActions';
import { selectPushToken } from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { getStore } from '@/store/storeAccessor';
import { showToast } from '@/utils/toastUtils';

import { enterSavedSession } from './activateSession';
import { openReplacements, type SavedSession } from './sessionRegistry';
import { markSessionExpired, removeSession } from './sessionsSlice';

export type HandoffResult = 'switched' | 'signed-out' | 'offline';

type CurrentLogin = {
  userId: number;
  label: string;
  headers: AuthHeaders;
};

let pending: Promise<HandoffResult> | null = null;

function exclusive(task: () => Promise<HandoffResult>): Promise<HandoffResult> {
  if (pending) {
    return pending;
  }
  let settle: (value: HandoffResult) => void = () => undefined;
  let fail: (error: unknown) => void = () => undefined;
  const run = new Promise<HandoffResult>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  pending = run.finally(() => {
    pending = null;
  });
  void task().then(settle, fail);
  return pending;
}

function currentLogin(): CurrentLogin | null {
  const { user, headers } = getStore().getState().auth;
  if (!user?.id || !headers) {
    return null;
  }
  return {
    userId: user.id,
    label: user.email || user.name || '',
    headers,
  };
}

function loginLabel(userId: number): string {
  const session = getStore()
    .getState()
    .sessions.sessions.find((item: SavedSession) => item.user.id === userId);
  return session?.user.email || session?.user.name || '';
}

async function firstReachableReplacement(
  dispatch: AppDispatch,
  leavingUserId: number,
): Promise<number | 'offline' | null> {
  const candidates = openReplacements(
    getStore().getState().sessions.sessions,
    leavingUserId,
    Date.now(),
  );
  for (const candidate of candidates) {
    const check = await AuthService.validateSession(candidate.headers);
    if (check === 'offline') {
      return 'offline';
    }
    if (check === 'unauthorized') {
      dispatch(markSessionExpired({ userId: candidate.user.id }));
      continue;
    }
    return candidate.user.id;
  }
  return null;
}

async function detachDevice(dispatch: AppDispatch): Promise<void> {
  await dispatch(callActions.endLocalCalls()).catch(() => undefined);
  await AsyncStorage.removeItem('cwCookie').catch(() => undefined);
  await RecentSearches.clearAll().catch(() => undefined);
  const pushToken = selectPushToken(getStore().getState());
  if (pushToken) {
    await dispatch(settingsActions.removeDevice({ pushToken }))
      .unwrap()
      .catch(() => undefined);
  }
  const voipToken = getVoipToken();
  if (voipToken) {
    await dispatch(settingsActions.removeDevice({ pushToken: voipToken }))
      .unwrap()
      .catch(() => undefined);
  }
}

async function revokeLogin(
  dispatch: AppDispatch,
  userId: number,
  headers: AuthHeaders,
): Promise<void> {
  await AuthService.signOut(headers).catch(() => undefined);
  dispatch(removeSession({ userId }));
}

async function takeOver(
  dispatch: AppDispatch,
  userId: number,
  message: string,
): Promise<HandoffResult> {
  const entered = await enterSavedSession(dispatch, userId);
  if (entered !== 'activated') {
    dispatch(logout());
    return 'signed-out';
  }
  showToast({ message });
  return 'switched';
}

function switchedCopy(left: string, right: string, expired: boolean): string {
  return i18n.t(expired ? 'SETTINGS.LOGOUT_SESSION_EXPIRED' : 'SETTINGS.LOGOUT_SWITCHED', {
    left,
    right,
  });
}

export function handoffDeadSession(
  dispatch: AppDispatch,
  requestClient?: string,
): Promise<HandoffResult> {
  return exclusive(async () => {
    const leaving = currentLogin();
    if (requestClient && leaving && leaving.headers.client !== requestClient) {
      return 'switched';
    }
    if (!leaving) {
      if (getStore().getState().auth.user) {
        dispatch(logout());
      }
      return 'signed-out';
    }
    dispatch(markSessionExpired({ userId: leaving.userId }));
    const next = await firstReachableReplacement(dispatch, leaving.userId);
    if (next === 'offline') {
      return 'offline';
    }
    await detachDevice(dispatch);
    if (next == null) {
      dispatch(logout());
      return 'signed-out';
    }
    return takeOver(dispatch, next, switchedCopy(leaving.label, loginLabel(next), true));
  });
}

export function signOutCurrentLogin(
  dispatch: AppDispatch,
  options?: { whenOffline?: 'stay' | 'drop' },
): Promise<HandoffResult> {
  return exclusive(async () => {
    const leaving = currentLogin();
    if (!leaving) {
      dispatch(logout());
      return 'signed-out';
    }
    const next = await firstReachableReplacement(dispatch, leaving.userId);
    if (next === 'offline' && options?.whenOffline !== 'drop') {
      return 'offline';
    }
    await detachDevice(dispatch);
    await revokeLogin(dispatch, leaving.userId, leaving.headers);
    if (typeof next !== 'number') {
      dispatch(logout());
      return 'signed-out';
    }
    return takeOver(dispatch, next, switchedCopy(leaving.label, loginLabel(next), false));
  });
}

export function signOutEveryLogin(dispatch: AppDispatch): Promise<HandoffResult> {
  return exclusive(async () => {
    const state = getStore().getState();
    const logins: { userId: number; headers: AuthHeaders }[] = state.sessions.sessions.map(
      (session: SavedSession) => ({
        userId: session.user.id,
        headers: session.headers,
      }),
    );
    const current = currentLogin();
    if (current && !logins.some(login => login.userId === current.userId)) {
      logins.push({ userId: current.userId, headers: current.headers });
    }
    await detachDevice(dispatch);
    await Promise.all(
      logins.map(login => AuthService.signOut(login.headers).catch(() => undefined)),
    );
    for (const login of logins) {
      dispatch(removeSession({ userId: login.userId }));
    }
    dispatch(logout());
    return 'signed-out';
  });
}
