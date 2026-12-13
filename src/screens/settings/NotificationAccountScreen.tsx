import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import Animated from 'react-native-reanimated';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useSelector } from 'react-redux';

import i18n from 'i18n';
import type { SettingsStackParamList } from '@/navigation/stack/settingsStackTypes';
import { selectUser } from '@/store/auth/authSelectors';
import type { NotificationPreferenceAccount } from '@/store/settings/settingsTypes';

import { NotificationsLoading } from './components/NotificationsLoading';
import { SettingsMenuRow, SettingsSection } from './components/SettingsMenu';
import { SettingsSubpage } from './components/SettingsSubpage';
import { SystemNotificationNote } from './components/SystemNotificationNote';
import { useNotificationPreferences } from './hooks/useNotificationPreferences';
import { SETTINGS_PUSH_FLAGS } from './notificationFlags';

type Preferences = ReturnType<typeof useNotificationPreferences>;

function eventRows(
  account: NotificationPreferenceAccount,
  preferences: Preferences,
): SettingsMenuRow[] {
  const disabled = !account.push_enabled;
  const flags = [
    {
      key: 'new-conversation',
      title: i18n.t('SETTINGS.NOTIFICATION_NEW_CONVERSATION'),
      flag: SETTINGS_PUSH_FLAGS.newConversation,
    },
    {
      key: 'assigned',
      title: i18n.t('SETTINGS.NOTIFICATION_ASSIGNED'),
      flag: SETTINGS_PUSH_FLAGS.assignedToMe,
    },
    {
      key: 'assigned-message',
      title: i18n.t('SETTINGS.NOTIFICATION_ASSIGNED_MESSAGE'),
      flag: SETTINGS_PUSH_FLAGS.assignedMessage,
    },
    {
      key: 'participating-message',
      title: i18n.t('SETTINGS.NOTIFICATION_PARTICIPATING_MESSAGE'),
      flag: SETTINGS_PUSH_FLAGS.participatingMessage,
    },
    {
      key: 'mentions',
      title: i18n.t('SETTINGS.NOTIFICATION_MENTION'),
      flag: SETTINGS_PUSH_FLAGS.mentions,
    },
  ];

  return flags.map(item => ({
    key: item.key,
    title: item.title,
    checked: account.selected_push_flags.includes(item.flag),
    disabled,
    onToggle: () => preferences.toggleFlag(account.id, item.flag),
  }));
}

function inboxRows(
  account: NotificationPreferenceAccount,
  preferences: Preferences,
): SettingsMenuRow[] {
  return account.inboxes.map(inbox => ({
    key: `inbox-${inbox.id}`,
    title: inbox.name,
    checked: !inbox.push_muted,
    disabled: !account.push_enabled,
    onToggle: () => preferences.toggleInbox(account.id, inbox.id),
  }));
}

const NotificationAccountScreen = () => {
  const tailwind = useTailwind();
  const route = useRoute<RouteProp<SettingsStackParamList, 'NotificationAccount'>>();
  const user = useSelector(selectUser);
  const preferences = useNotificationPreferences();
  const account = preferences.accounts.find(item => item.id === route.params.accountId);
  const fallbackName = user?.accounts?.find(item => item.id === route.params.accountId)?.name;
  const title = account?.name ?? fallbackName ?? i18n.t('SETTINGS.NOTIFICATIONS');

  return (
    <SettingsSubpage title={title}>
      <SystemNotificationNote />
      {!preferences.ready ? (
        <Animated.View style={tailwind.style('pt-2')}>
          <NotificationsLoading />
        </Animated.View>
      ) : null}
      {preferences.ready && !account ? (
        <Animated.Text style={tailwind.style('px-5 text-sm text-gray-700')}>
          {i18n.t('SETTINGS.NOTIFICATIONS_LOAD_ERROR')}
        </Animated.Text>
      ) : null}
      {account ? (
        <>
          <SettingsSection
            title={i18n.t('SETTINGS.NOTIFICATIONS_ACCOUNT_TITLE')}
            rows={[
              {
                key: 'push-enabled',
                title: i18n.t('SETTINGS.NOTIFICATIONS'),
                checked: account.push_enabled,
                onToggle: () => preferences.toggleAccountPush(account.id),
              },
            ]}
          />
          <SettingsSection
            title={i18n.t('SETTINGS.NOTIFICATIONS_WHEN_TITLE')}
            rows={eventRows(account, preferences)}
          />
          <SettingsSection
            title={i18n.t('SETTINGS.NOTIFICATIONS_INBOXES_TITLE')}
            emptyLabel={i18n.t('SETTINGS.NOTIFICATIONS_INBOXES_EMPTY')}
            rows={inboxRows(account, preferences)}
          />
        </>
      ) : null}
    </SettingsSubpage>
  );
};

export default NotificationAccountScreen;
