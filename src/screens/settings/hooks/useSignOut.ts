import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

import i18n from 'i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectUser } from '@/store/auth/authSelectors';
import { openReplacements } from '@/store/sessions/sessionRegistry';
import {
  signOutCurrentLogin,
  signOutEveryLogin,
  type HandoffResult,
} from '@/store/sessions/sessionHandoff';
import { selectSavedSessions } from '@/store/sessions/sessionsSlice';
import { showToast } from '@/utils/toastUtils';

export function useSignOut() {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectUser);
  const sessions = useAppSelector(selectSavedSessions);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutName = user?.email || user?.name || '';

  const signOut = useCallback(
    async (options?: { whenOffline?: 'stay' | 'drop' }): Promise<HandoffResult> => {
      setIsLoggingOut(true);
      try {
        const result = await signOutCurrentLogin(dispatch, options);
        if (result === 'offline') {
          showToast({ message: i18n.t('SETTINGS.ACCOUNTS_OFFLINE') });
        }
        return result;
      } finally {
        setIsLoggingOut(false);
      }
    },
    [dispatch],
  );

  const confirmSignOut = useCallback(() => {
    const others = user?.id == null ? [] : openReplacements(sessions, user.id, Date.now());
    Alert.alert(
      logoutName
        ? i18n.t('SETTINGS.LOGOUT_TITLE', { name: logoutName })
        : i18n.t('SETTINGS.LOGOUT'),
      others.length > 0 ? i18n.t('SETTINGS.LOGOUT_OTHERS_STAY') : i18n.t('SETTINGS.LOGOUT_MESSAGE'),
      [
        { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
        {
          text: i18n.t('SETTINGS.LOGOUT'),
          style: 'destructive',
          onPress: () => {
            void signOut();
          },
        },
      ],
    );
  }, [logoutName, sessions, signOut, user?.id]);

  const confirmSignOutAll = useCallback(() => {
    Alert.alert(i18n.t('SETTINGS.LOGOUT_ALL_TITLE'), i18n.t('SETTINGS.LOGOUT_ALL_MESSAGE'), [
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SETTINGS.LOGOUT_ALL'),
        style: 'destructive',
        onPress: () => {
          setIsLoggingOut(true);
          void signOutEveryLogin(dispatch).finally(() => setIsLoggingOut(false));
        },
      },
    ]);
  }, [dispatch]);

  return { isLoggingOut, logoutName, signOut, confirmSignOut, confirmSignOutAll };
}
