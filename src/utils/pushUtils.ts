import { Platform } from 'react-native';
import { NOTIFICATION_TYPES } from '@/constants';
import { Notification } from '@/types/Notification';
import { navigationRef } from '@/utils/navigationUtils';
import { transformNotification } from '@/utils/camelCaseKeys';

const ANDROID_CHANNEL_ID = 'default';

type NotifeeModule = typeof import('@notifee/react-native');

let notifeeModule: NotifeeModule | undefined;

const loadNotifee = (): NotifeeModule | undefined => {
  if (notifeeModule) {
    return notifeeModule;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    notifeeModule = require('@notifee/react-native') as NotifeeModule;
    return notifeeModule;
  } catch {
    return undefined;
  }
};

const notifee = () => loadNotifee()?.default;

export const clearAllDeliveredNotifications = async () => {
  if (Platform.OS === 'ios') {
    await notifee()?.cancelAllNotifications();
  }
};

export const updateBadgeCount = async ({ count = 0 }) => {
  if (Platform.OS === 'ios' && count >= 0) {
    await notifee()?.setBadgeCount(count);
  }
};

export const findConversationLinkFromPush = ({
  notification,
  installationUrl,
  currentAccountId,
}: {
  notification: Notification;
  installationUrl: string;
  currentAccountId?: number;
}) => {
  const { notificationType } = notification;

  if (NOTIFICATION_TYPES.includes(notificationType)) {
    const { primaryActor, primaryActorId, primaryActorType } = notification;
    let conversationId = null;
    if (primaryActorType === 'Conversation') {
      conversationId = primaryActor.id;
    } else if (primaryActorType === 'Message') {
      conversationId = primaryActor.conversationId;
    }
    if (conversationId) {
      // Older servers omit accountId; fall back to the active account so the link stays valid.
      const accountId = notification.accountId ?? currentAccountId;
      const conversationLink = `${installationUrl}/app/accounts/${accountId}/conversations/${conversationId}/${primaryActorId}/${primaryActorType}`;
      return conversationLink;
    }
  }
  return;
};

interface FCMMessage {
  data?: {
    payload?: string;
    notification?: string;
  };
}

// A push can arrive without the field the branch below reads, and its contents
// come from the server, so a parse is never assumed to succeed.
const parseJSON = (value?: string) => {
  if (!value) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const findNotificationFromFCM = ({ message }: { message: FCMMessage }) => {
  // FCM HTTP v1
  if (message?.data?.payload) {
    return parseJSON(message.data.payload)?.data?.notification ?? null;
  }
  // FCM legacy. It will be deprecated soon
  return parseJSON(message?.data?.notification);
};

export type ForegroundPush = FCMMessage & {
  notification?: { title?: string; body?: string };
};

export const conversationIdFromPush = (message: FCMMessage): number | null => {
  const raw = findNotificationFromFCM({ message });
  if (!raw) {
    return null;
  }
  const notification = transformNotification(raw);
  if (notification.primaryActorType === 'Conversation') {
    return notification.primaryActor?.id ?? null;
  }
  if (notification.primaryActorType === 'Message') {
    return notification.primaryActor?.conversationId ?? null;
  }
  return null;
};

export const shouldPresentForegroundNotification = (
  message: ForegroundPush,
  openConversationId?: number,
) => {
  const kind = (message.data as { type?: string } | undefined)?.type;
  if (kind === 'voice_call.incoming' || kind === 'voice_call.cancel') {
    return false;
  }
  if (!message.notification?.title && !message.notification?.body) {
    return false;
  }
  const conversationId = conversationIdFromPush(message);
  return conversationId == null || conversationId !== openConversationId;
};

const openConversationId = () => {
  const route = navigationRef.current?.getCurrentRoute();
  if (route?.name !== 'ChatScreen') {
    return undefined;
  }
  const conversationId = (route.params as { conversationId?: number } | undefined)?.conversationId;
  return typeof conversationId === 'number' ? conversationId : undefined;
};

export const presentForegroundNotification = async (message: ForegroundPush) => {
  if (!shouldPresentForegroundNotification(message, openConversationId())) {
    return;
  }
  const loaded = loadNotifee();
  if (!loaded) {
    return;
  }
  try {
    if (Platform.OS === 'android') {
      await loaded.default.createChannel({
        id: ANDROID_CHANNEL_ID,
        name: 'Default',
        importance: loaded.AndroidImportance.HIGH,
        sound: 'default',
      });
    }
    await loaded.default.displayNotification({
      title: message.notification?.title,
      body: message.notification?.body,
      data: { payload: message.data?.payload ?? '' },
      android: {
        channelId: ANDROID_CHANNEL_ID,
        pressAction: { id: 'default' },
        sound: 'default',
      },
      ios: {
        sound: 'default',
        foregroundPresentationOptions: { banner: true, list: true, sound: true },
      },
    });
  } catch {
    return;
  }
};
