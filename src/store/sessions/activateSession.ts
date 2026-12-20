import { authActions } from '@/store/auth/authActions';
import { AuthService } from '@/store/auth/authService';
import { restoreSession } from '@/store/auth/authSlice';
import type { AppDispatch } from '@/store';
import { selectPushToken } from '@/store/settings/settingsSelectors';
import { settingsActions } from '@/store/settings/settingsActions';
import { getStore } from '@/store/storeAccessor';
import { clearScopedData, ongoingCallAccountId } from '@/utils/accountUtils';

import { activationGate, type SavedSession } from './sessionRegistry';
import { markSessionExpired } from './sessionsSlice';

export type ActivationResult = 'activated' | 'current' | 'expired' | 'offline' | 'call' | 'missing';

export async function activateSavedSession(
  dispatch: AppDispatch,
  userId: number,
): Promise<ActivationResult> {
  const state = getStore().getState();
  const session = state.sessions.sessions.find((item: SavedSession) => item.user.id === userId);
  const gate = activationGate({
    session,
    activeUserId: state.auth.user?.id,
    activeClient: state.auth.headers?.client,
    now: Date.now(),
    callActive: ongoingCallAccountId() != null,
  });
  if (gate === 'missing' || gate === 'current' || gate === 'call') {
    return gate;
  }
  if (gate === 'expired' || !session) {
    dispatch(markSessionExpired({ userId }));
    return 'expired';
  }

  const check = await AuthService.validateSession(session.headers);
  if (check === 'unauthorized') {
    dispatch(markSessionExpired({ userId }));
    return 'expired';
  }
  if (check === 'offline') {
    return 'offline';
  }

  return enterSavedSession(dispatch, session.user.id);
}

export async function enterSavedSession(
  dispatch: AppDispatch,
  userId: number,
): Promise<'activated' | 'missing'> {
  const state = getStore().getState();
  const session = state.sessions.sessions.find((item: SavedSession) => item.user.id === userId);
  if (!session) {
    return 'missing';
  }

  const pushToken = selectPushToken(state);
  if (pushToken && state.auth.headers) {
    await dispatch(settingsActions.removeDevice({ pushToken }))
      .unwrap()
      .catch(() => undefined);
  }

  clearScopedData(dispatch);
  dispatch(restoreSession({ user: session.user, headers: session.headers }));
  void dispatch(authActions.getProfile());
  if (pushToken) {
    void dispatch(settingsActions.saveDeviceDetails());
  }
  return 'activated';
}
