import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectUserId } from '@/store/auth/authSelectors';
import { AuthService } from '@/store/auth/authService';
import { activateSavedSession, type ActivationResult } from '@/store/sessions/activateSession';
import {
  hasOtherDevice,
  hasWebSession,
  sessionIsExpired,
  sortSessions,
  type SavedSession,
} from '@/store/sessions/sessionRegistry';
import {
  markSessionExpired,
  removeSession,
  selectSavedSessions,
  setOtherSessions,
} from '@/store/sessions/sessionsSlice';
import { getStore } from '@/store/storeAccessor';
import { showToast } from '@/utils/toastUtils';

export function sessionPresence(session: SavedSession): string | null {
  if (hasWebSession(session.otherSessions)) {
    return i18n.t('SETTINGS.ACCOUNTS_WEB');
  }
  if (hasOtherDevice(session.otherSessions)) {
    return i18n.t('SETTINGS.ACCOUNTS_OTHER_DEVICE');
  }
  return null;
}

export function useAccountSessions() {
  const dispatch = useAppDispatch();
  const sessions = useAppSelector(selectSavedSessions);
  const activeUserId = useAppSelector(selectUserId);
  const now = Date.now();
  const ordered = useMemo(
    () => sortSessions(sessions, activeUserId, now),
    [activeUserId, now, sessions],
  );
  const active = ordered.find(session => session.user.id === activeUserId) ?? null;
  const activeExpired = active ? sessionIsExpired(active, now) : false;
  const [switchingId, setSwitchingId] = useState<number | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const refresh = async () => {
        if (activeUserId == null) {
          return;
        }
        let listed: Awaited<ReturnType<typeof AuthService.deviceSessions>> | null = null;
        try {
          listed = await AuthService.deviceSessions();
        } catch {
          listed = null;
        }
        if (!cancelled && listed) {
          dispatch(setOtherSessions({ userId: activeUserId, sessions: listed }));
        }
        const saved = getStore().getState().sessions.sessions;
        for (const session of saved) {
          if (cancelled || session.user.id === activeUserId || session.status === 'expired') {
            continue;
          }
          const check = await AuthService.validateSession(session.headers);
          if (cancelled) {
            return;
          }
          if (check === 'unauthorized') {
            dispatch(markSessionExpired({ userId: session.user.id }));
          }
        }
      };
      void refresh();
      return () => {
        cancelled = true;
      };
    }, [activeUserId, dispatch]),
  );

  const pick = useCallback(
    async (session: SavedSession): Promise<ActivationResult> => {
      if (sessionIsExpired(session, Date.now())) {
        return 'expired';
      }
      if (session.user.id === activeUserId) {
        return 'current';
      }
      setSwitchingId(session.user.id);
      const result = await activateSavedSession(dispatch, session.user.id);
      setSwitchingId(null);
      if (result === 'activated') {
        showToast({
          message: i18n.t('SETTINGS.ACCOUNTS_SWITCHED', {
            name: session.user.name || session.user.email,
          }),
        });
      } else if (result === 'offline') {
        showToast({ message: i18n.t('SETTINGS.ACCOUNTS_OFFLINE') });
      } else if (result === 'call') {
        showToast({ message: i18n.t('SETTINGS.ACCOUNTS_CALL') });
      }
      return result;
    },
    [activeUserId, dispatch],
  );

  const remove = useCallback(
    async (session: SavedSession) => {
      await AuthService.signOut(session.headers).catch(() => undefined);
      dispatch(removeSession({ userId: session.user.id }));
      showToast({
        message: i18n.t('SETTINGS.ACCOUNTS_REMOVED', {
          name: session.user.name || session.user.email,
        }),
      });
    },
    [dispatch],
  );

  return { ordered, active, activeExpired, activeUserId, switchingId, pick, remove };
}
