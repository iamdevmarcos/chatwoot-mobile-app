import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import i18n from 'i18n';
import { SettingsService } from '@/store/settings/settingsService';
import type {
  NotificationInboxPreferenceChange,
  NotificationPreferenceAccount,
  NotificationPreferenceInbox,
} from '@/store/settings/settingsTypes';
import { showRequestFailure } from '@/utils/requestError';
import { showToast } from '@/utils/toastUtils';

import {
  applyAccountPush,
  applySavedAccountSettings,
  applySelectedPushFlags,
  keepPreviousOnFailure,
  orderedPreferenceAccounts,
  setInboxPreference,
  toggleFlag,
} from '../notificationFlags';

const saveAccounts = (
  previous: NotificationPreferenceAccount[],
  request: () => Promise<NotificationPreferenceAccount[]>,
  setAccounts: (accounts: NotificationPreferenceAccount[]) => void,
) => {
  void keepPreviousOnFailure(previous, request).then(
    resolved => replaceAccounts(resolved, previous, setAccounts),
    error => {
      setAccounts(previous);
      showRequestFailure(error, i18n.t('SETTINGS.NOTIFICATIONS_SAVE_ERROR'));
    },
  );
};

const replaceAccounts = (
  resolved: NotificationPreferenceAccount[],
  previous: NotificationPreferenceAccount[],
  setAccounts: (accounts: NotificationPreferenceAccount[]) => void,
) => {
  setAccounts(resolved);
  if (resolved === previous) {
    showToast({ message: i18n.t('SETTINGS.NOTIFICATIONS_SAVE_ERROR') });
  }
};

export function useNotificationPreferences() {
  const [accounts, setAccounts] = useState<NotificationPreferenceAccount[]>([]);
  const [ready, setReady] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      SettingsService.getNotificationPreferences()
        .then(data => {
          if (!active) {
            return;
          }
          setAccounts(orderedPreferenceAccounts(data.accounts));
          setReady(true);
        })
        .catch(error => {
          if (active) {
            showRequestFailure(error, i18n.t('SETTINGS.NOTIFICATIONS_LOAD_ERROR'));
          }
        });
      return () => {
        active = false;
      };
    }, []),
  );

  const toggleAccountPush = useCallback(
    (accountId: number) => {
      const account = accounts.find(item => item.id === accountId);
      if (!ready || !account) {
        return;
      }
      const previous = accounts;
      const pushEnabled = !account.push_enabled;
      setAccounts(applyAccountPush(previous, accountId, pushEnabled));
      saveAccounts(
        previous,
        async () => {
          const saved = await SettingsService.updateAccountNotificationSettings({
            accountId,
            payload: { notification_settings: { push_enabled: pushEnabled } },
          });
          return applySavedAccountSettings(previous, accountId, saved);
        },
        setAccounts,
      );
    },
    [accounts, ready],
  );

  const toggleFlagForAccount = useCallback(
    (accountId: number, flag: string) => {
      const account = accounts.find(item => item.id === accountId);
      if (!ready || !account || !account.push_enabled) {
        return;
      }
      const previous = accounts;
      const flags = toggleFlag(account.selected_push_flags, flag);
      setAccounts(applySelectedPushFlags(previous, accountId, flags));
      saveAccounts(
        previous,
        async () => {
          const saved = await SettingsService.updateAccountNotificationSettings({
            accountId,
            payload: { notification_settings: { selected_push_flags: flags } },
          });
          return applySavedAccountSettings(previous, accountId, saved);
        },
        setAccounts,
      );
    },
    [accounts, ready],
  );

  const changeInbox = useCallback(
    (
      accountId: number,
      inboxId: number,
      build: (inbox: NotificationPreferenceInbox) => NotificationInboxPreferenceChange,
    ) => {
      const account = accounts.find(item => item.id === accountId);
      const inbox = account?.inboxes.find(item => item.id === inboxId);
      if (!ready || !account || !account.push_enabled || !inbox) {
        return;
      }
      const previous = accounts;
      const change = build(inbox);
      setAccounts(setInboxPreference(previous, accountId, inboxId, change));
      saveAccounts(
        previous,
        async () => {
          const saved = await SettingsService.setInboxPreferences({ inboxId, change });
          return setInboxPreference(previous, accountId, inboxId, {
            push_muted: saved.push_muted,
            push_unowned: saved.push_unowned,
          });
        },
        setAccounts,
      );
    },
    [accounts, ready],
  );

  const toggleInbox = useCallback(
    (accountId: number, inboxId: number) =>
      changeInbox(accountId, inboxId, inbox => ({ push_muted: !inbox.push_muted })),
    [changeInbox],
  );

  const toggleUnowned = useCallback(
    (accountId: number, inboxId: number) =>
      changeInbox(accountId, inboxId, inbox => ({ push_unowned: !inbox.push_unowned })),
    [changeInbox],
  );

  return {
    accounts,
    ready,
    toggleAccountPush,
    toggleFlag: toggleFlagForAccount,
    toggleInbox,
    toggleUnowned,
  };
}
