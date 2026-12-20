import AsyncStorage from '@react-native-async-storage/async-storage';
import { combineReducers, configureStore } from '@reduxjs/toolkit';

import i18n from '@/i18n';
import { AuthService } from '@/store/auth/authService';
import authReducer, { restoreSession } from '@/store/auth/authSlice';
import type { AuthHeaders } from '@/store/auth/authTypes';
import { setStore } from '@/store/storeAccessor';
import type { User } from '@/types/User';
import { showToast } from '@/utils/toastUtils';

import type { SavedSession } from '../sessionRegistry';
import { handoffDeadSession, signOutCurrentLogin, signOutEveryLogin } from '../sessionHandoff';
import sessionsReducer, { upsertSession } from '../sessionsSlice';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/utils/toastUtils', () => ({ showToast: jest.fn() }));
jest.mock('@/utils/accountUtils', () => ({
  clearScopedData: jest.fn(),
  ongoingCallAccountId: () => null,
}));
jest.mock('@/services/voice/chatwootCalls', () => ({ getVoipToken: () => null }));
jest.mock('@/store/call/callActions', () => ({
  callActions: { endLocalCalls: () => () => Promise.resolve() },
}));
jest.mock('@/store/settings/settingsActions', () => ({
  settingsActions: {
    removeDevice: () => () => {
      const result = Promise.resolve() as Promise<void> & { unwrap: () => Promise<void> };
      result.unwrap = () => Promise.resolve();
      return result;
    },
    saveDeviceDetails: () => ({ type: 'settings/saveDeviceDetails' }),
  },
}));
jest.mock('@/store/auth/authService', () => ({
  AuthService: {
    validateSession: jest.fn(),
    signOut: jest.fn().mockResolvedValue(undefined),
    getProfile: jest.fn().mockResolvedValue({}),
  },
}));

const validateSession = AuthService.validateSession as jest.Mock;
const revoke = AuthService.signOut as jest.Mock;

const headers = (client: string): AuthHeaders => ({
  'access-token': `token-${client}`,
  uid: `${client}@example.com`,
  client,
  expiry: '4102444800',
});

const person = (id: number): User =>
  ({
    id,
    name: `Agent ${id}`,
    email: `agent-${id}@example.com`,
    account_id: id,
    accounts: [],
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

const saved = (id: number, client: string): SavedSession => ({
  user: person(id),
  headers: headers(client),
  status: 'active',
  otherSessions: [],
});

const boot = (order: SavedSession[], activeId: number) => {
  const store = configureStore({
    reducer: combineReducers({
      auth: authReducer,
      sessions: sessionsReducer,
      settings: (state = { pushToken: 'push-token' }) => state,
    }),
  });
  setStore(store);
  order.forEach(session => store.dispatch(upsertSession(session)));
  const active = order.find(session => session.user.id === activeId);
  if (!active) {
    throw new Error('missing active session');
  }
  store.dispatch(restoreSession({ user: active.user, headers: active.headers }));
  return store;
};

describe('session handoff', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    validateSession.mockResolvedValue('valid');
  });

  it('signs out only the current login and enters the previous one', async () => {
    const current = saved(1, 'current');
    const previous = saved(2, 'previous');
    const store = boot([previous, current], 1);

    const result = await signOutCurrentLogin(store.dispatch);

    expect(result).toBe('switched');
    expect(revoke).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith(current.headers);
    expect(store.getState().auth.user?.id).toBe(2);
    expect(store.getState().auth.headers?.client).toBe('previous');
    expect(store.getState().sessions.sessions.map(session => session.user.id)).toEqual([2]);
    expect(showToast).toHaveBeenCalledWith({
      message: i18n.t('SETTINGS.LOGOUT_SWITCHED', {
        left: current.user.email,
        right: previous.user.email,
      }),
    });
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('cwCookie');
  });

  it('skips a rejected login and enters the one after it', async () => {
    const current = saved(1, 'current');
    const rejected = saved(2, 'rejected');
    const older = saved(3, 'older');
    const store = boot([older, rejected, current], 1);
    validateSession.mockImplementation(async (authHeaders?: AuthHeaders) =>
      authHeaders?.client === 'rejected' ? 'unauthorized' : 'valid',
    );

    await signOutCurrentLogin(store.dispatch);

    expect(store.getState().auth.user?.id).toBe(3);
    expect(store.getState().sessions.sessions.find(session => session.user.id === 2)?.status).toBe(
      'expired',
    );
    expect(
      store.getState().sessions.sessions.find(session => session.user.id === 1),
    ).toBeUndefined();
  });

  it('leaves the app when no other login is still valid', async () => {
    const current = saved(1, 'current');
    const store = boot([current], 1);

    const result = await signOutCurrentLogin(store.dispatch);

    expect(result).toBe('signed-out');
    expect(store.getState().auth.user).toBeNull();
    expect(revoke).toHaveBeenCalledWith(current.headers);
    expect(showToast).not.toHaveBeenCalled();
  });

  it('stays on the current login when the next one cannot be checked', async () => {
    const current = saved(1, 'current');
    const previous = saved(2, 'previous');
    const store = boot([previous, current], 1);
    validateSession.mockResolvedValue('offline');

    const result = await signOutCurrentLogin(store.dispatch);

    expect(result).toBe('offline');
    expect(store.getState().auth.user?.id).toBe(1);
    expect(store.getState().sessions.sessions.map(session => session.user.id)).toEqual([1, 2]);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('drops the current login when offline and the caller cannot stay', async () => {
    const current = saved(1, 'current');
    const previous = saved(2, 'previous');
    const store = boot([previous, current], 1);
    validateSession.mockResolvedValue('offline');

    const result = await signOutCurrentLogin(store.dispatch, { whenOffline: 'drop' });

    expect(result).toBe('signed-out');
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().sessions.sessions.map(session => session.user.id)).toEqual([2]);
    expect(revoke).toHaveBeenCalledWith(current.headers);
  });

  it('enters the previous login when the current token is already dead', async () => {
    const current = saved(1, 'current');
    const previous = saved(2, 'previous');
    const store = boot([previous, current], 1);

    const result = await handoffDeadSession(store.dispatch);

    expect(result).toBe('switched');
    expect(revoke).not.toHaveBeenCalled();
    expect(store.getState().auth.user?.id).toBe(2);
    expect(store.getState().sessions.sessions.find(session => session.user.id === 1)?.status).toBe(
      'expired',
    );
    expect(showToast).toHaveBeenCalledWith({
      message: i18n.t('SETTINGS.LOGOUT_SESSION_EXPIRED', {
        left: current.user.email,
        right: previous.user.email,
      }),
    });
  });

  it('signs out when the dead login has no replacement', async () => {
    const store = boot([saved(1, 'current')], 1);

    const result = await handoffDeadSession(store.dispatch);

    expect(result).toBe('signed-out');
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().sessions.sessions[0]?.status).toBe('expired');
    expect(revoke).not.toHaveBeenCalled();
  });

  it('signs every saved login out of the device', async () => {
    const current = saved(1, 'current');
    const previous = saved(2, 'previous');
    const store = boot([previous, current], 1);

    const result = await signOutEveryLogin(store.dispatch);

    expect(result).toBe('signed-out');
    expect(store.getState().auth.user).toBeNull();
    expect(store.getState().sessions.sessions).toEqual([]);
    expect(revoke).toHaveBeenCalledWith(current.headers);
    expect(revoke).toHaveBeenCalledWith(previous.headers);
  });

  it('ignores a 401 from the login that was just left', async () => {
    const store = boot([saved(2, 'previous'), saved(1, 'current')], 1);

    const result = await handoffDeadSession(store.dispatch, 'previous');

    expect(result).toBe('switched');
    expect(store.getState().auth.user?.id).toBe(1);
    expect(validateSession).not.toHaveBeenCalled();
    expect(revoke).not.toHaveBeenCalled();
  });

  it('does not start a second handoff while the first one is switching', async () => {
    const store = boot([saved(2, 'previous'), saved(1, 'current')], 1);
    validateSession.mockImplementation(async () => {
      void handoffDeadSession(store.dispatch);
      return 'valid';
    });

    await handoffDeadSession(store.dispatch);

    expect(validateSession).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.user?.id).toBe(2);
  });
});
