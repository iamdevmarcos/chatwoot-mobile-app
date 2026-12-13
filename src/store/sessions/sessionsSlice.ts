import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { authActions } from '@/store/auth/authActions';
import type { AuthHeaders, ProfileResponse } from '@/store/auth/authTypes';
import type { User } from '@/types/User';

import {
  publicUser,
  upsertSavedSession,
  type DeviceSession,
  type SavedSession,
} from './sessionRegistry';

type SessionsState = {
  sessions: SavedSession[];
};

const initialState: SessionsState = {
  sessions: [],
};

const sessionFromLogin = (payload: unknown): SavedSession | null => {
  if (!payload || typeof payload !== 'object' || !('user' in payload) || !('headers' in payload)) {
    return null;
  }
  const record = payload as { user?: User; headers?: AuthHeaders };
  if (!record.user || !record.headers) {
    return null;
  }
  return {
    user: publicUser(record.user),
    headers: record.headers,
    status: 'active',
    otherSessions: [],
  };
};

const userFromProfile = (payload: ProfileResponse | User): User | null => {
  if (payload && typeof payload === 'object' && 'user' in payload && payload.user?.id) {
    return payload.user;
  }
  if (payload && typeof payload === 'object' && 'id' in payload && 'email' in payload) {
    return payload;
  }
  return null;
};

const sessionsSlice = createSlice({
  name: 'sessions',
  initialState,
  reducers: {
    upsertSession(state, action: PayloadAction<SavedSession>) {
      state.sessions = upsertSavedSession(state.sessions, action.payload);
    },
    removeSession(state, action: PayloadAction<{ userId: number }>) {
      state.sessions = state.sessions.filter(session => session.user.id !== action.payload.userId);
    },
    markSessionExpired(state, action: PayloadAction<{ userId: number }>) {
      const session = state.sessions.find(item => item.user.id === action.payload.userId);
      if (session) {
        session.status = 'expired';
      }
    },
    markClientExpired(state, action: PayloadAction<{ client: string }>) {
      state.sessions.forEach(session => {
        if (session.headers.client === action.payload.client) {
          session.status = 'expired';
        }
      });
    },
    setOtherSessions(state, action: PayloadAction<{ userId: number; sessions: DeviceSession[] }>) {
      const session = state.sessions.find(item => item.user.id === action.payload.userId);
      if (session) {
        session.otherSessions = action.payload.sessions;
      }
    },
    ensureCurrentSession(state, action: PayloadAction<{ user: User; headers: AuthHeaders }>) {
      const next = publicUser(action.payload.user);
      const existing = state.sessions.find(item => item.user.id === next.id);
      if (!existing) {
        state.sessions.unshift({
          user: next,
          headers: action.payload.headers,
          status: 'active',
          otherSessions: [],
        });
        return;
      }
      existing.user = publicUser({ ...existing.user, ...next });
      if (existing.headers.client !== action.payload.headers.client) {
        existing.headers = action.payload.headers;
        existing.status = 'active';
      }
    },
  },
  extraReducers: builder => {
    const remember = (state: SessionsState, payload: unknown) => {
      const session = sessionFromLogin(payload);
      if (!session) {
        return;
      }
      state.sessions = upsertSavedSession(state.sessions, session);
    };

    builder
      .addCase(authActions.login.fulfilled, (state, action) => remember(state, action.payload))
      .addCase(authActions.verifyMfa.fulfilled, (state, action) => remember(state, action.payload))
      .addCase(authActions.loginWithSso.fulfilled, (state, action) =>
        remember(state, action.payload),
      )
      .addCase(authActions.getProfile.fulfilled, (state, action) => {
        const profile = userFromProfile(action.payload);
        if (!profile?.id) {
          return;
        }
        const session = state.sessions.find(item => item.user.id === profile.id);
        if (!session) {
          return;
        }
        session.user = publicUser({ ...session.user, ...profile });
      });
  },
});

export const {
  upsertSession,
  removeSession,
  markSessionExpired,
  markClientExpired,
  setOtherSessions,
  ensureCurrentSession,
} = sessionsSlice.actions;

export const selectSavedSessions = (state: { sessions: SessionsState }) => state.sessions.sessions;

export default sessionsSlice.reducer;
