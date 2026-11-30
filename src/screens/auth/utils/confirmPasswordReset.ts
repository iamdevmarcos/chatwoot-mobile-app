import { Alert } from 'react-native';

import i18n from '@/i18n';

export function confirmPasswordReset(email: string, onConfirm: () => void) {
  Alert.alert(
    i18n.t('SETTINGS.FORGOT_CURRENT_PASSWORD_TITLE'),
    i18n.t('SETTINGS.FORGOT_CURRENT_PASSWORD_MESSAGE', { email }),
    [
      { text: i18n.t('SETTINGS.LOGOUT_CANCEL'), style: 'cancel' },
      { text: i18n.t('SETTINGS.SEND_RESET_LINK'), onPress: onConfirm },
    ],
  );
}
