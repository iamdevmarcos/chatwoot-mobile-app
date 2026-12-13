import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import i18n from 'i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { RecentSearches } from '@/screens/search/utils/recentSearches';
import { getVoipToken } from '@/services/voice/chatwootCalls';
import { authActions } from '@/store/auth/authActions';
import { selectUserId } from '@/store/auth/authSelectors';
import { logout } from '@/store/auth/authSlice';
import { removeSession } from '@/store/sessions/sessionsSlice';
import { callActions } from '@/store/call/callActions';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectPushToken } from '@/store/settings/settingsSelectors';

export function useSignOut() {
  const dispatch = useAppDispatch();
  const pushToken = useAppSelector(selectPushToken);
  const userId = useAppSelector(selectUserId);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const signOut = useCallback(async () => {
    setIsLoggingOut(true);
    await dispatch(callActions.endLocalCalls()).catch(() => {});
    await AsyncStorage.removeItem('cwCookie');
    await RecentSearches.clearAll();
    await dispatch(settingsActions.removeDevice({ pushToken }));
    const voipToken = getVoipToken();
    if (voipToken) {
      await dispatch(settingsActions.removeDevice({ pushToken: voipToken }));
    }
    await dispatch(authActions.signOut())
      .unwrap()
      .catch(() => {});
    if (userId != null) {
      dispatch(removeSession({ userId }));
    }
    dispatch(logout());
  }, [dispatch, pushToken, userId]);

  const confirmSignOut = useCallback(() => {
    Alert.alert(i18n.t('SETTINGS.LOGOUT_TITLE'), i18n.t('SETTINGS.LOGOUT_MESSAGE'), [
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SETTINGS.LOGOUT'),
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  }, [signOut]);

  return { isLoggingOut, signOut, confirmSignOut };
}
