import { Alert, Platform } from 'react-native';
import { check, openSettings, PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import type { Permission, PermissionStatus } from 'react-native-permissions';

import i18n from '@/i18n';

const LEGACY_ANDROID_STORAGE_SDK = 28;

export type VoiceNotePermission = 'granted' | 'denied' | 'blocked';

const isAllowed = (status: PermissionStatus) =>
  status === RESULTS.GRANTED || status === RESULTS.LIMITED;

function microphonePermission(): Permission {
  return Platform.OS === 'ios' ? PERMISSIONS.IOS.MICROPHONE : PERMISSIONS.ANDROID.RECORD_AUDIO;
}

function toVoiceNotePermission(status: PermissionStatus): VoiceNotePermission {
  if (isAllowed(status)) return 'granted';
  if (status === RESULTS.BLOCKED) return 'blocked';
  return 'denied';
}

async function ask(permission: Permission): Promise<PermissionStatus> {
  const current = await check(permission);
  if (current !== RESULTS.DENIED) return current;
  return request(permission);
}

export async function requestVoiceNoteMicrophone(): Promise<VoiceNotePermission> {
  const microphone = toVoiceNotePermission(await ask(microphonePermission()));
  if (microphone !== 'granted') return microphone;
  if (Platform.OS !== 'android' || Number(Platform.Version) > LEGACY_ANDROID_STORAGE_SDK) {
    return 'granted';
  }
  return toVoiceNotePermission(await ask(PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE));
}

export function showVoiceNotePermissionAlert(status: Exclude<VoiceNotePermission, 'granted'>) {
  const blocked = status === 'blocked';
  Alert.alert(
    i18n.t('CONVERSATION.VOICE_NOTE.MICROPHONE_TITLE'),
    i18n.t(
      blocked
        ? 'CONVERSATION.VOICE_NOTE.MICROPHONE_BLOCKED'
        : 'CONVERSATION.VOICE_NOTE.MICROPHONE_DENIED',
    ),
    blocked
      ? [
          { text: i18n.t('CONVERSATION.VOICE_NOTE.NOT_NOW'), style: 'cancel' },
          {
            text: i18n.t('CONVERSATION.VOICE_NOTE.OPEN_SETTINGS'),
            onPress: () => {
              openSettings().catch(() => undefined);
            },
          },
        ]
      : [{ text: i18n.t('CONVERSATION.VOICE_NOTE.OK') }],
  );
}
