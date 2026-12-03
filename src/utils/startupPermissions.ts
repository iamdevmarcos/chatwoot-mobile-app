import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  check,
  checkNotifications,
  PERMISSIONS,
  request,
  requestNotifications,
  RESULTS,
} from 'react-native-permissions';
import type { Permission } from 'react-native-permissions';

const STORAGE_KEY = 'startupPermissionsRequested';
const ANDROID_BLUETOOTH_SDK = 31;

const notificationOptions = ['alert', 'sound', 'badge'] as const;

function startupPermissions(): Permission[] {
  if (Platform.OS === 'ios') {
    return [PERMISSIONS.IOS.MICROPHONE, PERMISSIONS.IOS.CAMERA, PERMISSIONS.IOS.PHOTO_LIBRARY];
  }

  const permissions: Permission[] = [PERMISSIONS.ANDROID.RECORD_AUDIO, PERMISSIONS.ANDROID.CAMERA];
  if (Number(Platform.Version) >= ANDROID_BLUETOOTH_SDK) {
    permissions.push(PERMISSIONS.ANDROID.BLUETOOTH_CONNECT);
  }
  return permissions;
}

async function askWhenUndecided(permission: Permission): Promise<void> {
  const current = await check(permission);
  if (current !== RESULTS.DENIED) return;
  await request(permission);
}

export async function requestStartupPermissions(): Promise<void> {
  const { status } = await checkNotifications();
  if (status === RESULTS.DENIED) {
    await requestNotifications([...notificationOptions]);
  }

  for (const permission of startupPermissions()) {
    await askWhenUndecided(permission);
  }
}

export async function requestStartupPermissionsOnce(): Promise<void> {
  if ((await AsyncStorage.getItem(STORAGE_KEY)) === 'yes') return;
  await requestStartupPermissions();
  await AsyncStorage.setItem(STORAGE_KEY, 'yes');
}
