import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useState } from 'react';
import { Linking, Pressable } from 'react-native';
import Animated from 'react-native-reanimated';
import { checkNotifications } from 'react-native-permissions';

import i18n from 'i18n';
import { showToast } from '@/utils/toastUtils';

import { systemNotificationsNeedSettings } from '../notificationFlags';

export function SystemNotificationNote() {
  const tailwind = useTailwind();
  const [needsSettings, setNeedsSettings] = useState(false);

  useEffect(() => {
    let active = true;
    checkNotifications()
      .then(({ status }) => {
        if (active) {
          setNeedsSettings(systemNotificationsNeedSettings(status));
        }
      })
      .catch(() => {
        if (active) {
          setNeedsSettings(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Animated.View style={tailwind.style('px-5 pb-3 gap-1')}>
      <Animated.Text style={tailwind.style('text-sm text-gray-700')}>
        {i18n.t('SETTINGS.NOTIFICATIONS_SYSTEM_NOTE')}
      </Animated.Text>
      {needsSettings ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Linking.openSettings().catch(() => {
              showToast({ message: i18n.t('ERRORS.UNABLE_TO_OPEN_LINK') });
            });
          }}
          style={tailwind.style('min-h-[44px] justify-center')}>
          <Animated.Text style={tailwind.style('text-base font-inter-medium-24 text-gray-950')}>
            {i18n.t('SETTINGS.NOTIFICATIONS_OPEN_SYSTEM')}
          </Animated.Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
