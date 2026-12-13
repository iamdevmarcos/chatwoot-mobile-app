import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import i18n from 'i18n';
import type { SettingsStackParamList } from '@/navigation/stack/settingsStackTypes';
import type { NotificationPreferenceAccount } from '@/store/settings/settingsTypes';

import { NotificationsLoading } from './components/NotificationsLoading';
import { SettingsSection } from './components/SettingsMenu';
import { SettingsSubpage } from './components/SettingsSubpage';
import { SystemNotificationNote } from './components/SystemNotificationNote';
import { useNotificationPreferences } from './hooks/useNotificationPreferences';
import { accountPushSummary } from './notificationFlags';

const SINGLE_MUTED_INBOX = 1;

function mutedInboxCount(account: NotificationPreferenceAccount): number {
  return account.inboxes.filter(inbox => inbox.push_muted).length;
}

function accountSummary(account: NotificationPreferenceAccount): string {
  const muted = mutedInboxCount(account);
  const summary = accountPushSummary({ pushEnabled: account.push_enabled, mutedInboxCount: muted });
  if (summary === 'off') {
    return i18n.t('SETTINGS.NOTIFICATIONS_SUMMARY_OFF');
  }
  if (summary === 'partial') {
    if (muted === SINGLE_MUTED_INBOX) {
      return i18n.t('SETTINGS.NOTIFICATIONS_SUMMARY_MUTED_ONE');
    }
    return i18n.t('SETTINGS.NOTIFICATIONS_SUMMARY_MUTED', { count: muted });
  }
  return i18n.t('SETTINGS.NOTIFICATIONS_SUMMARY_ON');
}

const NotificationsScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation<NativeStackNavigationProp<SettingsStackParamList>>();
  const { accounts, ready } = useNotificationPreferences();

  return (
    <SettingsSubpage title={i18n.t('SETTINGS.NOTIFICATIONS')}>
      <SystemNotificationNote />
      {ready ? (
        <SettingsSection
          rows={accounts.map(account => ({
            key: `account-${account.id}`,
            title: account.name,
            value: accountSummary(account),
            onPress: () => navigation.navigate('NotificationAccount', { accountId: account.id }),
          }))}
        />
      ) : (
        <Animated.View style={tailwind.style('pt-6')}>
          <NotificationsLoading />
        </Animated.View>
      )}
    </SettingsSubpage>
  );
};

export default NotificationsScreen;
