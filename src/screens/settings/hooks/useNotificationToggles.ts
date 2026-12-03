import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import i18n from 'i18n';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { settingsActions } from '@/store/settings/settingsActions';
import { selectNotificationSettings } from '@/store/settings/settingsSelectors';
import { showToast } from '@/utils/toastUtils';

import { toggleFlag } from '../notificationFlags';

export function useNotificationToggles() {
  const dispatch = useAppDispatch();
  const settings = useAppSelector(selectNotificationSettings);
  const [pushFlags, setPushFlags] = useState(settings?.selected_push_flags ?? []);
  const [ready, setReady] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      dispatch(settingsActions.getNotificationSettings())
        .unwrap()
        .then(data => {
          if (!active) {
            return;
          }
          setPushFlags(data.selected_push_flags ?? []);
          setReady(true);
        })
        .catch(() => {
          if (active) {
            showToast({ message: i18n.t('SETTINGS.NOTIFICATIONS_LOAD_ERROR') });
          }
        });
      return () => {
        active = false;
      };
    }, [dispatch]),
  );

  const toggle = useCallback(
    (flag: string) => {
      if (!ready) {
        return;
      }
      const previous = pushFlags;
      const next = toggleFlag(previous, flag);
      setPushFlags(next);
      dispatch(
        settingsActions.updateNotificationSettings({
          notification_settings: {
            selected_email_flags: settings?.selected_email_flags ?? [],
            selected_push_flags: next,
          },
        }),
      )
        .unwrap()
        .then(data => {
          setPushFlags(data.selected_push_flags ?? next);
        })
        .catch(() => {
          setPushFlags(previous);
          showToast({ message: i18n.t('SETTINGS.NOTIFICATIONS_SAVE_ERROR') });
        });
    },
    [dispatch, pushFlags, ready, settings?.selected_email_flags],
  );

  const enabled = useCallback((flag: string) => pushFlags.includes(flag), [pushFlags]);

  return { ready, enabled, toggle };
}
