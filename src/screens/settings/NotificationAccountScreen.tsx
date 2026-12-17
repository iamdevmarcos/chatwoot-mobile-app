import { useTailwind } from '@/theme/useTailwind';
import React, { useMemo, useRef } from 'react';
import { Alert, ScrollView, View } from 'react-native';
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
import { NotificationTourOverlay } from './notification-tour/NotificationTourOverlay';
import { buildTourSteps } from './notification-tour/notificationTour';
import { useNotificationTour } from './notification-tour/useNotificationTour';

type Preferences = ReturnType<typeof useNotificationPreferences>;

function eventRows(
  account: NotificationPreferenceAccount,
  preferences: Preferences,
): SettingsMenuRow[] {
  const disabled = !account.push_enabled;
  const flags = [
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
      key: 'mentions',
      title: i18n.t('SETTINGS.NOTIFICATION_MENTION'),
      flag: SETTINGS_PUSH_FLAGS.mentions,
    },
    {
      key: 'new-conversation',
      title: i18n.t('SETTINGS.NOTIFICATION_NEW_CONVERSATION'),
      flag: SETTINGS_PUSH_FLAGS.newConversation,
    },
    {
      key: 'participating-message',
      title: i18n.t('SETTINGS.NOTIFICATION_PARTICIPATING_MESSAGE'),
      flag: SETTINGS_PUSH_FLAGS.participatingMessage,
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

function confirmFollowingUnowned(inboxName: string, onConfirm: () => void) {
  Alert.alert(
    i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_CONFIRM_TITLE', { inbox: inboxName }),
    i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_CONFIRM_BODY'),
    [
      { text: i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_CONFIRM_CANCEL'), style: 'cancel' },
      { text: i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_CONFIRM_ACTION'), onPress: onConfirm },
    ],
  );
}

function unownedRows(
  account: NotificationPreferenceAccount,
  preferences: Preferences,
): SettingsMenuRow[] {
  return account.inboxes.map(inbox => ({
    key: `unowned-${inbox.id}`,
    title: inbox.name,
    checked: inbox.push_unowned,
    disabled: !account.push_enabled || inbox.push_muted,
    onToggle: () => {
      if (inbox.push_unowned) {
        preferences.toggleUnowned(account.id, inbox.id);
        return;
      }
      confirmFollowingUnowned(inbox.name, () => preferences.toggleUnowned(account.id, inbox.id));
    },
  }));
}

const SectionNote = ({ text }: { text: string }) => {
  const tailwind = useTailwind();
  return (
    <Animated.Text style={tailwind.style('px-5 pt-2 text-sm leading-[20px] text-gray-700')}>
      {text}
    </Animated.Text>
  );
};

const NotificationAccountScreen = () => {
  const tailwind = useTailwind();
  const route = useRoute<RouteProp<SettingsStackParamList, 'NotificationAccount'>>();
  const user = useSelector(selectUser);
  const preferences = useNotificationPreferences();
  const scrollRef = useRef<ScrollView>(null);
  const account = preferences.accounts.find(item => item.id === route.params.accountId);
  const fallbackName = user?.accounts?.find(item => item.id === route.params.accountId)?.name;
  const title = account?.name ?? fallbackName ?? i18n.t('SETTINGS.NOTIFICATIONS');
  const hasInboxes = (account?.inboxes.length ?? 0) > 0;
  const unownedVisible = account?.unowned_visible ?? false;
  const steps = useMemo(
    () => buildTourSteps({ hasInboxes, unownedVisible }),
    [hasInboxes, unownedVisible],
  );
  const tour = useNotificationTour({
    steps,
    ready: preferences.ready && Boolean(account),
    scrollRef,
  });

  return (
    <SettingsSubpage
      title={title}
      scrollRef={scrollRef}
      scrollEnabled={!tour.active}
      overlay={<NotificationTourOverlay tour={tour} />}>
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
            rows={[
              {
                key: 'tour',
                title: i18n.t('SETTINGS.NOTIFICATION_TOUR.REPLAY'),
                onPress: tour.start,
              },
            ]}
          />
          <View {...tour.targetProps('account')}>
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
          </View>
          <View {...tour.targetProps('events')}>
            <SettingsSection
              title={i18n.t('SETTINGS.NOTIFICATIONS_WHEN_TITLE')}
              rows={eventRows(account, preferences)}
            />
          </View>
          <View {...tour.targetProps('inboxes')}>
            <SettingsSection
              title={i18n.t('SETTINGS.NOTIFICATIONS_INBOXES_TITLE')}
              emptyLabel={i18n.t('SETTINGS.NOTIFICATIONS_INBOXES_EMPTY')}
              rows={inboxRows(account, preferences)}
            />
            {hasInboxes ? (
              <SectionNote text={i18n.t('SETTINGS.NOTIFICATIONS_INBOXES_NOTE')} />
            ) : null}
          </View>
          {account.unowned_visible && hasInboxes ? (
            <View {...tour.targetProps('unowned')}>
              <SettingsSection
                title={i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_TITLE')}
                rows={unownedRows(account, preferences)}
              />
              <SectionNote text={i18n.t('SETTINGS.NOTIFICATIONS_UNOWNED_NOTE')} />
            </View>
          ) : null}
        </>
      ) : null}
    </SettingsSubpage>
  );
};

export default NotificationAccountScreen;
