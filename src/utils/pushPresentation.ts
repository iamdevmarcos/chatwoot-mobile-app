import { NOTIFICATION_TYPES } from '@/constants';
import { getStore } from '@/store/storeAccessor';
import { resolveAccountSwitch, switchAccount } from '@/utils/accountUtils';
import { transformNotification } from '@/utils/camelCaseKeys';
import { navigationRef } from '@/utils/navigationUtils';
import { conversationIdFromPush, findNotificationFromFCM } from '@/utils/pushUtils';

type NotifeeModule = typeof import('@notifee/react-native');

const loadNotifee = (): NotifeeModule | undefined => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@notifee/react-native') as NotifeeModule;
  } catch {
    return undefined;
  }
};

export const openPushPayload = (payload?: string) => {
  if (!payload) {
    return;
  }
  const raw = findNotificationFromFCM({ message: { data: { payload } } });
  if (!raw) {
    return;
  }
  const notification = transformNotification(raw);
  if (!NOTIFICATION_TYPES.includes(notification.notificationType)) {
    return;
  }
  const store = getStore();
  const targetAccountId = resolveAccountSwitch(notification.accountId);
  if (targetAccountId && !switchAccount(store.dispatch, targetAccountId)) {
    return;
  }
  const conversationId = conversationIdFromPush({ data: { payload } });
  if (!conversationId) {
    return;
  }
  navigationRef.current?.navigate('ChatScreen', {
    conversationId,
    primaryActorId: notification.primaryActorId,
    primaryActorType: notification.primaryActorType,
  });
};

let pressesBound = false;

export const bindNotificationPresses = () => {
  if (pressesBound) {
    return;
  }
  const loaded = loadNotifee();
  if (!loaded) {
    return;
  }
  pressesBound = true;
  const open = (payload: unknown) => {
    if (typeof payload === 'string') {
      openPushPayload(payload);
    }
  };
  loaded.default.onForegroundEvent(({ type, detail }) => {
    if (type !== loaded.EventType.PRESS) {
      return;
    }
    open(detail.notification?.data?.payload);
  });
  void loaded.default.onBackgroundEvent(async ({ type, detail }) => {
    if (type !== loaded.EventType.PRESS) {
      return;
    }
    open(detail.notification?.data?.payload);
  });
};
